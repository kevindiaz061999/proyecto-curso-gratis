-- Fecha de apertura de los simulacros + webinars gratuitos, clases grabadas e inscripciones

alter table public.simulacros add column if not exists opens_at timestamptz;

-- No se puede iniciar un simulacro antes de su apertura (el staff sí, para revisarlo)
create or replace function public.check_simulacro_abierto() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_open timestamptz;
begin
  select opens_at into v_open from public.simulacros where id = new.simulacro_id;
  if v_open is not null and v_open > now() and not public.is_staff() then
    raise exception 'Este simulacro se habilita el %', to_char(v_open at time zone 'America/Guayaquil', 'DD/MM/YYYY');
  end if;
  return new;
end $$;
drop trigger if exists attempts_simulacro_abierto on public.attempts;
create trigger attempts_simulacro_abierto before insert on public.attempts
  for each row execute function public.check_simulacro_abierto();

-- Calendario de aperturas: General 1 ya; General 2 a finales de diciembre; General 3 a mediados de enero
update public.simulacros set opens_at = null where kind = 'general' and sort = 1;
update public.simulacros set opens_at = '2026-12-29 00:00:00-05' where kind = 'general' and sort = 2;
update public.simulacros set opens_at = '2027-01-15 00:00:00-05' where kind = 'general' and sort = 3;

-- Webinars en vivo y clases grabadas
create table if not exists public.webinars (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'webinar' check (kind in ('webinar', 'clase')),
  title text not null,
  description text,
  speaker text,
  career text references public.careers(code),          -- null = para todas las carreras
  starts_at timestamptz,
  duration_min int not null default 60 check (duration_min between 10 and 480),
  join_url text,
  recording_url text,
  published boolean not null default true,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists webinars_starts_idx on public.webinars (starts_at);
alter table public.webinars enable row level security;
create policy "webinars visibles" on public.webinars for select to anon, authenticated
  using (published or (select public.is_staff()));
create policy "webinars staff" on public.webinars for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

create table if not exists public.webinar_signups (
  webinar_id uuid not null references public.webinars(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (webinar_id, user_id)
);
create index if not exists webinar_signups_user_idx on public.webinar_signups (user_id);
alter table public.webinar_signups enable row level security;
create policy "inscripciones propias o staff" on public.webinar_signups for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));
create policy "inscribirse" on public.webinar_signups for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "desinscribirse" on public.webinar_signups for delete to authenticated
  using (user_id = (select auth.uid()));

-- Número de inscritos por webinar (visible para todos, sin datos personales)
create or replace function public.webinar_counts() returns table (webinar_id uuid, n bigint)
language sql stable security definer set search_path = '' as $$
  select webinar_id, count(*) from public.webinar_signups group by webinar_id
$$;
grant execute on function public.webinar_counts() to anon, authenticated;
