create table public.contact_rate_limits (
  bucket text not null,
  key text not null,
  window_start bigint not null,
  hits integer not null default 0,
  primary key (bucket, key, window_start)
);

create index contact_rate_limits_window_start_idx
  on public.contact_rate_limits (window_start);

alter table public.contact_rate_limits enable row level security;

revoke all on table public.contact_rate_limits from public, anon, authenticated;
grant all on table public.contact_rate_limits to service_role;

create policy "Service role can manage contact rate limits"
  on public.contact_rate_limits
  for all
  to service_role
  using (true)
  with check (true);

create or replace function public.increment_contact_rate_limit(
  p_bucket text,
  p_key text,
  p_window_seconds integer
)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_window bigint;
  v_hits integer;
begin
  if p_bucket is null or p_key is null or p_window_seconds <= 0 then
    raise exception 'Invalid rate limit arguments';
  end if;

  v_window := floor(extract(epoch from now()) / p_window_seconds)::bigint;

  insert into public.contact_rate_limits (bucket, key, window_start, hits)
  values (p_bucket, p_key, v_window, 1)
  on conflict (bucket, key, window_start)
  do update set hits = public.contact_rate_limits.hits + 1
  returning hits into v_hits;

  return v_hits;
end;
$$;

revoke all on function public.increment_contact_rate_limit(text, text, integer)
  from public, anon, authenticated;
grant execute on function public.increment_contact_rate_limit(text, text, integer)
  to service_role;