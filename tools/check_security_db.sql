-- This file is ONLY for a fresh disposable local PostgreSQL database.
-- It deliberately creates a minimal test double for Supabase roles and auth claims.
\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb)
$$;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(auth.jwt()->>'sub','')::uuid
$$;
grant usage on schema auth to anon,authenticated;
grant execute on function auth.jwt(),auth.uid() to anon,authenticated;
insert into auth.users values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
\ir ../supabase/schema.sql
insert into tc_private.settings(legacy_hmac_key) values(repeat('a',64));
create table tc_private.test_tokens(label text primary key, code text);
-- Permissions and migration cleanup.
do $$
begin
  if has_table_privilege('anon','public.used_transfer_codes','INSERT') or has_table_privilege('authenticated','public.player_saves','SELECT')
    or has_table_privilege('anon','public.transfer_codes','SELECT') or has_schema_privilege('anon','tc_private','USAGE')
    or has_function_privilege('anon','public.tc_put_save(jsonb,bigint)','EXECUTE')
    or to_regprocedure('public.tc_redeem(text,uuid,jsonb,bigint)') is not null
  then raise exception 'Unexpected direct permission'; end if;
end $$;
-- A legitimate game member: quote-like SQL remains only data.
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","email":"angler_a@players.aansensei.dev","is_anonymous":false}',false);
set role authenticated;
do $$
declare p jsonb:=jsonb_build_object('state',jsonb_build_object('g',42,'own','{}'::jsonb),'name','''; DROP TABLE public.player_saves; --');
begin
  if public.tc_put_save(p,0)<>1 then raise exception 'Initial version'; end if;
  if public.tc_get_save()->'payload'<>p then raise exception 'SQL injection altered data'; end if;
  begin perform public.tc_put_save(p,0); raise exception 'Stale overwrite';
    exception when others then if sqlerrm<>'SAVE_CONFLICT' then raise; end if; end;
  begin perform public.tc_put_save('{"state":{"own":{"__proto__":{"x":1}}},"name":"bad"}',1); raise exception 'Prototype accepted';
    exception when others then if sqlerrm<>'BAD_SAVE' then raise; end if; end;
  begin perform public.tc_put_save(jsonb_build_object('state',jsonb_build_object('own','{}'::jsonb,'extra',repeat('x',530000)),'name',''),1); raise exception 'Oversize accepted';
    exception when others then if sqlerrm<>'BAD_SAVE' then raise; end if; end;
  begin perform public.tc_put_save(p,-1); raise exception 'Negative revision accepted';
    exception when others then if sqlerrm<>'BAD_SAVE' then raise; end if; end;
end $$;
reset role;
-- Create test tokens as the fixture owner, retaining caller's JWT identity.
insert into tc_private.test_tokens values ('guest',public.tc_issue_transfer()),('rollback',public.tc_issue_transfer()),('race',public.tc_issue_transfer()),('expiry',public.tc_issue_transfer());
do $$
begin
  if exists(select 1 from tc_private.test_tokens where code !~ '^TC2-[0-9a-f]{64}$') then raise exception 'Weak token format'; end if;
  if (select count(*) from public.transfer_codes)<>4 then raise exception 'Issue count'; end if;
end $$;
-- Non-game / anonymous Supabase users may not use cloud save.
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","email":"outside@example.com","is_anonymous":false}',false);
set role authenticated;
do $$ begin
  begin perform public.tc_get_save(); raise exception 'Foreign account accepted';
    exception when others then if sqlerrm<>'LOGIN_REQUIRED' then raise; end if; end;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","email":"angler_b@players.aansensei.dev","is_anonymous":true}',false);
set role authenticated;
do $$ begin
  begin perform public.tc_issue_transfer(); raise exception 'Anonymous issue accepted';
    exception when others then if sqlerrm<>'LOGIN_REQUIRED' then raise; end if; end;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","email":"angler_b@players.aansensei.dev","is_anonymous":false}',false);
set role authenticated;
do $$ begin
  if public.tc_get_save() is not null then raise exception 'Cross-user read'; end if;
end $$;
reset role;
-- Stale account claim rolls back token consumption, then current revision works.
do $$
declare c text:=(select code from tc_private.test_tokens where label='rollback'); r jsonb;
begin
  begin perform public.tc_claim_transfer(c,'aaaa0000-1111-4111-8111-111111111111',9); raise exception 'Stale claim accepted';
    exception when others then if sqlerrm<>'SAVE_CONFLICT' then raise; end if; end;
  r:=public.tc_claim_transfer(c,'bbbb0000-1111-4111-8111-111111111111',0);
  if (r->>'version')::bigint<>1 or public.tc_get_save()->'payload'<>r->'payload' then raise exception 'Atomic claim not stored'; end if;
end $$;
select set_config('request.jwt.claims','{}',false);
-- An SQLite-style injection string or a random key cannot create a redemption row.
set role anon;
do $$ begin
  begin perform public.tc_preview_transfer('''; DROP TABLE public.player_saves; --'); raise exception 'SQL injection accepted';
    exception when others then if sqlerrm<>'BAD_CODE' then raise; end if; end;
  begin perform public.tc_claim_transfer('TC2-'||repeat('f',64),'aaaa0000-1111-4111-8111-111111111111',null); raise exception 'Unissued code accepted';
    exception when others then if sqlerrm<>'BAD_CODE' then raise; end if; end;
  begin perform public.tc_claim_legacy(repeat('f',64),'aaaa0000-1111-4111-8111-111111111111',repeat('f',64),null,null); raise exception 'Unsigned legacy accepted';
    exception when others then if sqlerrm<>'BAD_CODE' then raise; end if; end;
end $$;
reset role;
do $$
declare c text:=(select code from tc_private.test_tokens where label='guest'); r jsonb; d text:=repeat('b',64); sig text;
begin
  if (select count(*) from public.transfer_codes)<>4 or (select count(*) from public.used_transfer_codes)<>0 then raise exception 'Invalid tokens created records'; end if;
  if public.tc_preview_transfer(c)->'state'->>'g'<>'42' then raise exception 'Preview mismatch'; end if;
  r:=public.tc_claim_transfer(c,'aaaa0000-1111-4111-8111-111111111111',null);
  if (r->>'retry')::boolean or r->'payload'->'state'->>'g'<>'42' then raise exception 'Guest claim failed'; end if;
  if not (public.tc_claim_transfer(c,'aaaa0000-1111-4111-8111-111111111111',null)->>'retry')::boolean then raise exception 'Idempotent retry failed'; end if;
  begin perform public.tc_claim_transfer(c,'bbbb0000-1111-4111-8111-111111111111',null); raise exception 'Replay accepted';
    exception when others then if sqlerrm<>'CODE_USED' then raise; end if; end;
  begin perform public.tc_preview_transfer(c); raise exception 'Used snapshot disclosed';
    exception when others then if sqlerrm<>'CODE_USED' then raise; end if; end;
  sig:=encode(extensions.hmac(convert_to(d||':aaaa0000-1111-4111-8111-111111111111:guest','UTF8'),decode(repeat('a',64),'hex'),'sha256'),'hex');
  r:=public.tc_claim_legacy(d,'aaaa0000-1111-4111-8111-111111111111',sig,null,null);
  if (r->>'retry')::boolean then raise exception 'Legacy first claim'; end if;
  if not (public.tc_claim_legacy(d,'aaaa0000-1111-4111-8111-111111111111',sig,null,null)->>'retry')::boolean then raise exception 'Legacy retry'; end if;
end $$;
update public.transfer_codes set expires_at=now()-interval '1 day' where digest=encode(extensions.digest(convert_to((select code from tc_private.test_tokens where label='expiry'),'UTF8'),'sha256'),'hex');
do $$
declare c text:=(select code from tc_private.test_tokens where label='expiry');
begin
  begin perform public.tc_claim_transfer(c,'aaaa0000-1111-4111-8111-111111111111',null); raise exception 'Expired claim accepted';
    exception when others then if sqlerrm<>'BAD_CODE' then raise; end if; end;
end $$;
-- Reapplication may not erase old claims or expose the old RPC.
\ir ../supabase/schema.sql
do $$ begin
  if (select count(*) from public.used_transfer_codes)<>1 or (select count(*) from public.transfer_codes)<>4
     then raise exception 'Migration damaged history'; end if;
end $$;
-- Durable limits must hold even when requests bypass the Worker.
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","email":"angler_a@players.aansensei.dev","is_anonymous":false}',false);
set role authenticated;
do $$
declare p jsonb:=public.tc_get_save()->'payload'; v bigint:=(public.tc_get_save()->>'version')::bigint; blocked boolean:=false;
begin
  for i in 1..61 loop
    begin v:=public.tc_put_save(p,v);
      exception when others then if sqlerrm<>'RATE_LIMIT' then raise; end if; blocked:=true; exit;
    end;
  end loop;
  if not blocked then raise exception 'Write quota bypassed'; end if;
  blocked:=false;
  for i in 1..11 loop
    begin perform public.tc_issue_transfer();
      exception when others then if sqlerrm<>'RATE_LIMIT' then raise; end if; blocked:=true; exit;
    end;
  end loop;
  if not blocked then raise exception 'Issuance quota bypassed'; end if;
end $$;
reset role;
select 'PASS: database authorization, SQL injection, validation, migration, token lifecycle, quotas and legacy HMAC' as result;
