-- Apply after schema.sql as postgres in the dedicated Try Catch project.
begin;
-- A valid access JWT alone does not prove that its Auth session still exists.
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
revoke all on function tc_private.member_id() from public, anon, authenticated;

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
revoke all on function public.tc_valid_payload(jsonb) from public, anon, authenticated;

-- New objects created by postgres in this dedicated project require explicit grants.
alter default privileges for role postgres revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres revoke all on tables from public, anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres in schema public revoke all on tables from public, anon, authenticated;
alter default privileges for role postgres in schema tc_private revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres in schema tc_private revoke all on tables from public, anon, authenticated;
-- Bind the exact UTF-8 JSON text and optimistic version to the legacy claim.
-- The old implementation remains private to preserve redemption history and atomicity.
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
revoke all on function public.tc_claim_legacy(text,uuid,text,jsonb,bigint) from public, anon, authenticated;
revoke all on function public.tc_claim_legacy_bound(text,uuid,text,text,bigint) from public, anon, authenticated;
grant execute on function public.tc_claim_legacy_bound(text,uuid,text,text,bigint) to anon, authenticated;
-- A bearer code can be claimed once. An unconsumed preview only reveals the
-- card presence and balances displayed by the preview UI.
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
revoke all on function public.tc_preview_transfer(text) from public, anon, authenticated;
grant execute on function public.tc_preview_transfer(text) to anon, authenticated;
commit;
