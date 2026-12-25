create table if not exists public.contact_rate_limits (
  bucket text not null,
  key text not null,
  window_start bigint not null,
  hits integer not null default 0,
  primary key (bucket, key, window_start)
);

create index if not exists contact_rate_limits_window_start_idx
  on public.contact_rate_limits (window_start);

alter table public.contact_rate_limits enable row level security;

drop policy if exists "Service role can manage contact rate limits"
  on public.contact_rate_limits;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'contact_rate_limit_owner') then
    create role contact_rate_limit_owner nologin;
  end if;
end
$$;

alter table public.contact_rate_limits owner to contact_rate_limit_owner;
grant usage on schema public to contact_rate_limit_owner;
grant select, insert, update on table public.contact_rate_limits to contact_rate_limit_owner;
revoke all on table public.contact_rate_limits
  from public, anon, authenticated, service_role;

drop function if exists public.increment_contact_rate_limit(text, text, integer);

create or replace function public.check_contact_rate_limit(
  p_ip_600_key text,
  p_ip_3600_key text,
  p_email_key text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_rule record;
  v_now bigint;
  v_window bigint;
  v_hits integer;
  v_allowed boolean := true;
  v_retry bigint := 0;
  v_any boolean := false;
begin
  if p_ip_600_key is null and p_ip_3600_key is null and p_email_key is null then
    raise exception 'Invalid rate limit request';
  end if;

  for v_rule in
    select *
    from (values
      (1, 'ip_600', p_ip_600_key, 600, 5),
      (2, 'ip_3600', p_ip_3600_key, 3600, 20),
      (3, 'email_3600', p_email_key, 3600, 3)
    ) as v(position integer, bucket text, key text, window_seconds integer, max_hits integer)
    order by v.position
  loop
    if v_rule.key is null then
      continue;
    end if;

    if v_rule.key !~ '^[0-9a-f]{64}$' then
      raise exception 'Invalid rate limit key';
    end if;

    v_any := true;
    v_now := floor(extract(epoch from now()))::bigint;
    v_window := floor(extract(epoch from now()) / v_rule.window_seconds)::bigint;

    insert into public.contact_rate_limits (bucket, key, window_start, hits)
    values (v_rule.bucket, v_rule.key, v_window, 0)
    on conflict (bucket, key, window_start) do nothing;

    select hits
      into v_hits
    from public.contact_rate_limits
    where bucket = v_rule.bucket
      and key = v_rule.key
      and window_start = v_window
    for update;

    if v_hits >= v_rule.max_hits then
      v_allowed := false;
      v_retry := greatest(
        v_retry,
        (v_window + 1) * v_rule.window_seconds - v_now
      );
    end if;
  end loop;

  if not v_any then
    raise exception 'Invalid rate limit request';
  end if;

  if not v_allowed then
    raise exception 'CONTACT_RATE_LIMIT_REJECTED';
  end if;

  for v_rule in
    select *
    from (values
      (1, 'ip_600', p_ip_600_key, 600, 5),
      (2, 'ip_3600', p_ip_3600_key, 3600, 20),
      (3, 'email_3600', p_email_key, 3600, 3)
    ) as v(position integer, bucket text, key text, window_seconds integer, max_hits integer)
    order by v.position
  loop
    if v_rule.key is null then
      continue;
    end if;

    v_window := floor(extract(epoch from now()) / v_rule.window_seconds)::bigint;

    update public.contact_rate_limits
    set hits = hits + 1
    where bucket = v_rule.bucket
      and key = v_rule.key
      and window_start = v_window;

    if not found then
      raise exception 'Rate limit state changed';
    end if;
  end loop;

  return jsonb_build_object('allowed', true, 'retry_after_seconds', 0);

exception
  when others then
    if SQLERRM = 'CONTACT_RATE_LIMIT_REJECTED' then
      return jsonb_build_object(
        'allowed',
        false,
        'retry_after_seconds', greatest(1, v_retry)
      );
    end if;
    raise;
end;
$$;

alter function public.check_contact_rate_limit(text, text, text)
  owner to contact_rate_limit_owner;

revoke all on function public.check_contact_rate_limit(text, text, text)
  from public, anon, authenticated;
grant execute on function public.check_contact_rate_limit(text, text, text)
  to service_role;