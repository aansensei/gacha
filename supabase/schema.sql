-- Try Catch database migration. Run in the dedicated Supabase project as postgres.
-- The browser never receives a database/service-role key. All SQL is static and typed.
begin;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists tc_private;
revoke all on schema tc_private from public, anon, authenticated;

create table if not exists public.player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  version bigint not null default 1 check (version > 0),
  updated_at timestamptz not null default now()
);
-- Existing TC1 redemption history is preserved across migrations.
create table if not exists public.used_transfer_codes (
  digest text primary key check (digest ~ '^[0-9a-f]{64}$'),
  attempt uuid not null,
  claimed_by uuid,
  save_version bigint,
  claimed_at timestamptz not null default now()
);
create table if not exists public.transfer_codes (
  digest text primary key check (digest ~ '^[0-9a-f]{64}$'),
  issuer uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null,
  attempt uuid,
  claimed_by uuid,
  claimed_at timestamptz,
  save_version bigint
);
create index if not exists transfer_codes_issuer_time on public.transfer_codes(issuer,issued_at desc);
create index if not exists transfer_codes_expiry on public.transfer_codes(expires_at);
-- Provision one shared HMAC key separately in SQL Editor and Worker secrets.
-- With no key, legacy migration is deliberately unavailable (fail closed).
create table if not exists tc_private.settings (
  singleton boolean primary key default true check (singleton),
  legacy_hmac_key text not null check (legacy_hmac_key ~ '^[0-9a-f]{64}$')
);
create table if not exists tc_private.save_rate (
  user_id uuid primary key references auth.users(id) on delete cascade,
  minute timestamptz not null,
  count integer not null check(count between 1 and 60)
);
create table if not exists tc_private.legacy_daily_count (
  day date primary key,
  count integer not null check(count between 0 and 5000)
);
alter table public.player_saves enable row level security;
alter table public.used_transfer_codes enable row level security;
alter table public.transfer_codes enable row level security;
alter table tc_private.settings enable row level security;
alter table tc_private.legacy_daily_count enable row level security;
alter table tc_private.save_rate enable row level security;
revoke all on public.player_saves, public.used_transfer_codes, public.transfer_codes,
  tc_private.settings, tc_private.legacy_daily_count, tc_private.save_rate from public, anon, authenticated;
-- Safety migration: eliminate the old publicly writable arbitrary hash RPC.
drop function if exists public.tc_redeem(text,uuid,jsonb,bigint);

-- Check actual verified Auth claims, not metadata supplied by a player.
create or replace function tc_private.member_id()
returns uuid language sql stable set search_path = '' as $$
  select case when auth.uid() is not null
    and coalesce(auth.jwt()->>'email','') ~ '^[a-z0-9_]{3,24}@players\.aansensei\.dev$'
    and coalesce(auth.jwt()->>'is_anonymous','false') = 'false'
    and exists (
      select 1 from auth.sessions s
      where s.id = case when coalesce(auth.jwt()->>'session_id','') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        then (auth.jwt()->>'session_id')::uuid else null end
      and s.user_id = auth.uid()
      and s.created_at > now()-interval '30 days'
    )
    then auth.uid() else null end;
$$;

-- Structural limits are defense-in-depth, not an anti-cheat engine.
create or replace function public.tc_valid_payload(p jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare bad boolean; nodes bigint;
begin
  if not coalesce(jsonb_typeof(p) = 'object'
    and jsonb_typeof(p->'state') = 'object'
    and jsonb_typeof(p->'state'->'own') = 'object'
    and jsonb_typeof(p->'name') = 'string'
    and char_length(p->>'name') <= 160
    and octet_length(p::text) <= 524288, false) then return false; end if;
  -- Reject extra top-level data, prototype-pollution keys, excessive nesting,
  -- unbounded strings, and abusive arrays/objects. Function never evaluates JSON.
  if exists (select 1 from jsonb_object_keys(p) k where k not in ('state','name'))
    then return false; end if;
  with recursive tree(k,v,depth) as (
    select ''::text,p,0
    union all
    select ch.k,ch.v,t.depth+1 from tree t
    cross join lateral (
      select e.key k,e.value v from jsonb_each(case when jsonb_typeof(t.v)='object' then t.v else '{}'::jsonb end) e
      union all
      select ''::text,a.value from jsonb_array_elements(case when jsonb_typeof(t.v)='array' then t.v else '[]'::jsonb end) a
    ) ch
    where t.depth <= 12
  )
  select count(*),coalesce(bool_or(depth>12 or k in ('__proto__','constructor','prototype') or length(k)>128
    or (jsonb_typeof(v)='string' and length(v #>> '{}')>1000)
    or (case when jsonb_typeof(v)='number' then abs((v #>> '{}')::numeric)>1.7976931348623157e308::numeric else false end)
    or (case when jsonb_typeof(v)='array' then jsonb_array_length(v)>1500 else false end)),false)
    into nodes,bad from tree;
  return not bad and nodes <= 25000;
end;
$$;

create or replace function public.tc_get_save()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare result jsonb; uid uuid := tc_private.member_id();
begin
  if uid is null then raise exception 'LOGIN_REQUIRED'; end if;
  select jsonb_build_object('payload', payload, 'version', version)
    into result from public.player_saves where user_id = uid;
  return result;
end;
$$;

-- A stale device can never silently overwrite a newer save.
create or replace function public.tc_put_save(p_payload jsonb, p_version bigint)
returns bigint language plpgsql security definer set search_path = '' as $$
declare uid uuid := tc_private.member_id(); next_version bigint;
begin
  if uid is null then raise exception 'LOGIN_REQUIRED'; end if;
  if p_version is null or p_version < 0 or p_version > 9007199254740990
    or not public.tc_valid_payload(p_payload) then raise exception 'BAD_SAVE'; end if;
  -- Per-account durable write quota also protects against a bypass of the BFF.
  insert into tc_private.save_rate(user_id,minute,count) values(uid,date_trunc('minute',now()),1)
    on conflict(user_id) do update set minute=excluded.minute,
      count=case when tc_private.save_rate.minute=excluded.minute then tc_private.save_rate.count+1 else 1 end
    where tc_private.save_rate.minute<>excluded.minute or tc_private.save_rate.count<60;
  if not found then raise exception 'RATE_LIMIT'; end if;
  if p_version = 0 then
    insert into public.player_saves(user_id,payload)
      values(uid,p_payload) on conflict(user_id) do nothing returning version into next_version;
  else
    update public.player_saves set payload=p_payload, version=version+1, updated_at=now()
      where user_id=uid and version=p_version returning version into next_version;
  end if;
  if next_version is null then raise exception 'SAVE_CONFLICT'; end if;
  return next_version;
end;
$$;

-- TC2: 256 random bits from PostgreSQL, never a client-generated or stored raw code.
-- Issuance requires a permanent game account and a previously synced save.
create or replace function public.tc_issue_transfer()
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid := tc_private.member_id(); p jsonb; token text; h text;
begin
  if uid is null then raise exception 'LOGIN_REQUIRED'; end if;
  -- Same-user concurrent issuance is serialized with a row lock.
  select payload into p from public.player_saves where user_id=uid for update;
  if p is null or not public.tc_valid_payload(p) then raise exception 'BAD_SAVE'; end if;
  delete from public.transfer_codes where issuer=uid and expires_at<now()-interval '1 day';
  if (select count(*) from public.transfer_codes where issuer=uid and issued_at>now()-interval '1 hour') >= 10
    or (select count(*) from public.transfer_codes where issuer=uid and issued_at>now()-interval '1 day') >= 20
    or (select count(*) from public.transfer_codes where issuer=uid and expires_at>now() and claimed_at is null) >= 20
    then raise exception 'RATE_LIMIT'; end if;
  token := 'TC2-' || encode(extensions.gen_random_bytes(32),'hex');
  h := encode(extensions.digest(convert_to(token,'UTF8'),'sha256'),'hex');
  insert into public.transfer_codes(digest,issuer,payload,expires_at)
    values(h,uid,p,now()+interval '7 days');
  return token;
end;
$$;

create or replace function public.tc_preview_transfer(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.transfer_codes%rowtype; st jsonb; cards jsonb; balances jsonb;
begin
  if p_code is null or p_code !~ '^TC2-[0-9a-f]{64}$' then raise exception 'BAD_CODE'; end if;
  select * into r from public.transfer_codes
    where digest=encode(extensions.digest(convert_to(p_code,'UTF8'),'sha256'),'hex');
  if not found or r.expires_at <= now() then raise exception 'BAD_CODE'; end if;
  if r.claimed_at is not null then raise exception 'CODE_USED'; end if;
  st:=r.payload->'state';
  select coalesce(jsonb_object_agg(e.key,1),'{}'::jsonb) into cards
    from jsonb_each(case when jsonb_typeof(st->'own')='object' then st->'own' else '{}'::jsonb end) e
    where case when jsonb_typeof(e.value)='number' then (e.value #>> '{}')::numeric>0 else false end;
  select jsonb_object_agg(k,case when jsonb_typeof(st->k)='number'
    then greatest(0,least((st->>k)::numeric,9007199254740991)) else 0 end)
    into balances from unnest(array['g','pos','taken','paid']) k;
  return jsonb_build_object('state',balances||jsonb_build_object('own',cards),'name','');
end;
$$;

-- Claim known TC2 tokens only. Missing tokens cannot create any rows.
-- Lock before inspecting consumption so parallel requests have exactly one winner.
create or replace function public.tc_claim_transfer(p_code text,p_attempt uuid,p_version bigint default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.transfer_codes%rowtype; uid uuid; v bigint;
begin
  if p_code is null or p_code !~ '^TC2-[0-9a-f]{64}$' or p_attempt is null then raise exception 'BAD_CODE'; end if;
  if p_version is not null then uid:=tc_private.member_id(); if uid is null then raise exception 'LOGIN_REQUIRED'; end if; end if;
  select * into r from public.transfer_codes
    where digest=encode(extensions.digest(convert_to(p_code,'UTF8'),'sha256'),'hex') for update;
  if not found or r.expires_at <= now() then raise exception 'BAD_CODE'; end if;
  if r.claimed_at is not null then
    if r.attempt is distinct from p_attempt or r.claimed_by is distinct from uid then raise exception 'CODE_USED'; end if;
    return jsonb_build_object('payload',r.payload,'version',r.save_version,'retry',true);
  end if;
  if uid is not null then v:=public.tc_put_save(r.payload,p_version); end if;
  update public.transfer_codes set attempt=p_attempt,claimed_by=uid,claimed_at=now(),save_version=v where digest=r.digest;
  return jsonb_build_object('payload',r.payload,'version',v,'retry',false);
end;
$$;

-- Legacy TC1 only: Worker authenticates/validates the envelope and signs the claim
-- with an independent secret. Arbitrary unauthenticated digests are rejected.
create or replace function public.tc_claim_legacy(
  p_digest text,p_attempt uuid,p_signature text,p_payload jsonb default null,p_version bigint default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid; prior public.used_transfer_codes%rowtype; inserted text; v bigint; secret text; sig text;
begin
  if p_digest is null or p_digest !~ '^[0-9a-f]{64}$' or p_attempt is null
    or p_signature is null or p_signature !~ '^[0-9a-f]{64}$' then raise exception 'BAD_CODE'; end if;
  if p_version is not null then
    uid:=tc_private.member_id(); if uid is null then raise exception 'LOGIN_REQUIRED'; end if;
    if not public.tc_valid_payload(p_payload) then raise exception 'BAD_SAVE'; end if;
  elsif p_payload is not null then raise exception 'BAD_SAVE'; end if;
  select legacy_hmac_key into secret from tc_private.settings where singleton;
  if secret is null then raise exception 'LEGACY_DISABLED'; end if;
  sig:=encode(extensions.hmac(convert_to(p_digest||':'||p_attempt::text||':'||coalesce(uid::text,'guest'),'UTF8'),
    decode(secret,'hex'),'sha256'),'hex');
  if sig is distinct from p_signature then raise exception 'BAD_CODE'; end if;
  insert into public.used_transfer_codes(digest,attempt,claimed_by)
    values(p_digest,p_attempt,uid) on conflict(digest) do nothing returning digest into inserted;
  if inserted is null then
    select * into prior from public.used_transfer_codes where digest=p_digest;
    if prior.attempt is distinct from p_attempt or prior.claimed_by is distinct from uid then raise exception 'CODE_USED'; end if;
    return jsonb_build_object('version',prior.save_version,'retry',true);
  end if;
  -- Distributed abuse ceiling for old client-generated codes only. Rollback
  -- the claim if quota or account save fails.
  insert into tc_private.legacy_daily_count(day,count) values((now() at time zone 'UTC')::date,1)
    on conflict(day) do update set count=tc_private.legacy_daily_count.count+1
    where tc_private.legacy_daily_count.count<5000;
  if not found then raise exception 'RATE_LIMIT'; end if;
  if uid is not null then
    v:=public.tc_put_save(p_payload,p_version);
    update public.used_transfer_codes set save_version=v where digest=p_digest;
  end if;
  return jsonb_build_object('version',v,'retry',false);
end;
$$;

create or replace function public.tc_claim_legacy_bound(
  p_digest text,p_attempt uuid,p_signature text,p_payload_text text default null,p_version bigint default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid; secret text; expected text; old_signature text; payload jsonb;
begin
  if p_digest is null or p_digest !~ '^[0-9a-f]{64}$' or p_attempt is null
    or p_signature is null or p_signature !~ '^[0-9a-f]{64}$' then raise exception 'BAD_CODE'; end if;
  if p_version is not null then
    uid:=tc_private.member_id(); if uid is null then raise exception 'LOGIN_REQUIRED'; end if;
    if p_payload_text is null or octet_length(p_payload_text)>524288
      or p_version<0 or p_version>9007199254740990 then raise exception 'BAD_SAVE'; end if;
  elsif p_payload_text is not null then raise exception 'BAD_SAVE'; end if;
  select legacy_hmac_key into secret from tc_private.settings where singleton;
  if secret is null then raise exception 'LEGACY_DISABLED'; end if;
  expected:=encode(extensions.hmac(convert_to(
    'tc1-v2:'||p_digest||':'||p_attempt::text||':'||coalesce(uid::text,'guest')||':'||
    coalesce(p_version::text,'guest')||':'||
    encode(extensions.digest(convert_to(coalesce(p_payload_text,''),'UTF8'),'sha256'),'hex'),'UTF8'),
    decode(secret,'hex'),'sha256'),'hex');
  if expected is distinct from p_signature then raise exception 'BAD_CODE'; end if;
  if p_payload_text is not null then
    begin payload:=p_payload_text::jsonb; exception when invalid_text_representation then raise exception 'BAD_SAVE'; end;
    if not public.tc_valid_payload(payload) then raise exception 'BAD_SAVE'; end if;
  end if;
  old_signature:=encode(extensions.hmac(convert_to(p_digest||':'||p_attempt::text||':'||coalesce(uid::text,'guest'),'UTF8'),
    decode(secret,'hex'),'sha256'),'hex');
  return public.tc_claim_legacy(p_digest,p_attempt,old_signature,payload,p_version);
end;
$$;

revoke all on function tc_private.member_id() from public, anon, authenticated;
revoke all on function public.tc_valid_payload(jsonb) from public, anon, authenticated;
revoke all on function public.tc_get_save() from public, anon, authenticated;
revoke all on function public.tc_put_save(jsonb,bigint) from public, anon, authenticated;
revoke all on function public.tc_issue_transfer() from public, anon, authenticated;
revoke all on function public.tc_preview_transfer(text) from public, anon, authenticated;
revoke all on function public.tc_claim_transfer(text,uuid,bigint) from public, anon, authenticated;
revoke all on function public.tc_claim_legacy(text,uuid,text,jsonb,bigint) from public, anon, authenticated;
revoke all on function public.tc_claim_legacy_bound(text,uuid,text,text,bigint) from public, anon, authenticated;
grant execute on function public.tc_get_save(),public.tc_put_save(jsonb,bigint),public.tc_issue_transfer() to authenticated;
grant execute on function public.tc_preview_transfer(text),public.tc_claim_transfer(text,uuid,bigint),
  public.tc_claim_legacy_bound(text,uuid,text,text,bigint) to anon, authenticated;
alter default privileges for role postgres revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres revoke all on tables from public, anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres in schema public revoke all on tables from public, anon, authenticated;
alter default privileges for role postgres in schema tc_private revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres in schema tc_private revoke all on tables from public, anon, authenticated;
commit;
