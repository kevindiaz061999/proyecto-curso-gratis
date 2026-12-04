-- MEDUCATORS · Gamificación: XP, niveles, rachas, juegos, concursos en vivo (Ferias) y sorteos

create or replace function public.today_ec() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'America/Guayaquil')::date $$;

-- ============ Estadísticas y XP ============
create table public.player_stats (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  xp int not null default 0,
  streak int not null default 0,
  best_streak int not null default 0,
  last_day date
);
create table public.xp_events (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount int not null,
  reason text not null,
  created_at timestamptz not null default now()
);
create index xp_events_created_idx on public.xp_events (created_at desc);
create index xp_events_user_idx on public.xp_events (user_id);

create table public.game_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  career text references public.careers(code),
  kind text not null check (kind in ('simulacro', 'relampago', 'supervivencia', 'diaria', 'concurso')),
  correct int not null default 0,
  total int not null default 0,
  score int not null default 0,
  meta jsonb not null default '{}'::jsonb,
  day date not null default public.today_ec(),
  created_at timestamptz not null default now()
);
create index game_runs_user_idx on public.game_runs (user_id, kind);
create unique index game_runs_diaria_uniq on public.game_runs (user_id, day) where kind = 'diaria';

alter table public.player_stats enable row level security;
alter table public.xp_events enable row level security;
alter table public.game_runs enable row level security;
create policy "stats propias o staff" on public.player_stats for select to authenticated using (user_id = (select auth.uid()) or (select public.is_staff()));
create policy "xp propio o staff" on public.xp_events for select to authenticated using (user_id = (select auth.uid()) or (select public.is_staff()));
create policy "juegos propios o staff" on public.game_runs for select to authenticated using (user_id = (select auth.uid()) or (select public.is_staff()));

-- Suma XP y actualiza la racha diaria (uso interno)
create or replace function public._grant_xp(p_user uuid, p_amount int, p_reason text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d date := public.today_ec(); s public.player_stats;
begin
  insert into public.player_stats (user_id) values (p_user) on conflict do nothing;
  select * into s from public.player_stats where user_id = p_user for update;
  s.streak := case when s.last_day = d then greatest(s.streak, 1) when s.last_day = d - 1 then s.streak + 1 else 1 end;
  update public.player_stats set xp = xp + p_amount, streak = s.streak, best_streak = greatest(best_streak, s.streak), last_day = d
    where user_id = p_user returning * into s;
  if p_amount <> 0 then insert into public.xp_events (user_id, amount, reason) values (p_user, p_amount, p_reason); end if;
  return jsonb_build_object('xp_gained', p_amount, 'xp', s.xp, 'streak', s.streak);
end $$;

-- XP al terminar un simulacro
create or replace function public.on_attempt_finished() returns trigger
language plpgsql security definer set search_path = '' as $$
declare car text; xp int;
begin
  if old.finished_at is null and new.finished_at is not null and coalesce(new.total, 0) > 0 then
    select career into car from public.simulacros where id = new.simulacro_id;
    insert into public.game_runs (user_id, career, kind, correct, total, score, meta)
      values (new.user_id, car, 'simulacro', new.correct, new.total, round(coalesce(new.score, 0) * 100), jsonb_build_object('attempt_id', new.id, 'simulacro_id', new.simulacro_id));
    xp := least(new.correct * 2 + 20, 300);
    perform public._grant_xp(new.user_id, xp, 'Simulacro');
  end if;
  return new;
end $$;
create trigger attempts_finished_xp after update on public.attempts
  for each row execute function public.on_attempt_finished();

-- Registrar un juego individual (Reto Relámpago, Muerte Súbita)
create or replace function public.record_game(p_kind text, p_correct int, p_total int, p_score int, p_meta jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); car text; xp int; tot int; cor int;
begin
  if uid is null then raise exception 'Inicia sesión'; end if;
  if p_kind not in ('relampago', 'supervivencia') then raise exception 'Juego no válido'; end if;
  tot := least(greatest(coalesce(p_total, 0), 0), 80);
  cor := least(greatest(coalesce(p_correct, 0), 0), tot);
  select carrera into car from public.profiles where id = uid;
  xp := case p_kind when 'relampago' then cor * 5 + least(greatest(coalesce(p_score, 0), 0), 15000) / 250 else cor * 6 end;
  xp := least(xp, 200);
  insert into public.game_runs (user_id, career, kind, correct, total, score, meta)
    values (uid, car, p_kind, cor, tot, least(greatest(coalesce(p_score, 0), 0), 15000), coalesce(p_meta, '{}'::jsonb));
  return public._grant_xp(uid, xp, case p_kind when 'relampago' then 'Reto Relámpago' else 'Muerte Súbita' end);
end $$;

-- Pregunta del día (la misma para toda la carrera)
create or replace function public._daily_qid(p_career text) returns text
language sql stable security definer set search_path = '' as $$
  select id from public.questions where career = p_career and status = 'published'
  order by md5(id || public.today_ec()::text) limit 1
$$;

create or replace function public.daily_question() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); car text; qid text; r public.game_runs;
begin
  select carrera into car from public.profiles where id = uid;
  qid := public._daily_qid(car);
  if qid is null then return null; end if;
  select * into r from public.game_runs where user_id = uid and kind = 'diaria' and day = public.today_ec();
  return jsonb_build_object('id', qid, 'answered', r.id is not null, 'option', r.meta->'option', 'correct', r.correct = 1);
end $$;

create or replace function public.answer_daily(p_option int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); car text; qid text; ans int; ok boolean; g jsonb;
begin
  if uid is null then raise exception 'Inicia sesión'; end if;
  select carrera into car from public.profiles where id = uid;
  qid := public._daily_qid(car);
  if qid is null then raise exception 'No hay pregunta del día'; end if;
  if exists (select 1 from public.game_runs where user_id = uid and kind = 'diaria' and day = public.today_ec()) then
    raise exception 'Ya respondiste la pregunta de hoy';
  end if;
  select answer into ans from public.questions where id = qid;
  ok := p_option = ans;
  insert into public.game_runs (user_id, career, kind, correct, total, score, meta)
    values (uid, car, 'diaria', case when ok then 1 else 0 end, 1, case when ok then 1 else 0 end, jsonb_build_object('qid', qid, 'option', p_option));
  g := public._grant_xp(uid, case when ok then 15 else 5 end, 'Pregunta del día');
  return g || jsonb_build_object('correct', ok, 'answer', ans);
end $$;

-- Preguntas al azar para los juegos (respeta RLS)
create or replace function public.random_questions(p_career text, p_n int, p_component text default null)
returns setof public.questions
language sql volatile set search_path = '' as $$
  select * from public.questions
  where career = p_career and status = 'published' and (p_component is null or component = p_component)
  order by random() limit least(greatest(p_n, 1), 100)
$$;

-- Mis estadísticas para el panel del estudiante
create or replace function public.my_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); s public.player_stats; car text; r jsonb; wk int; rk int;
begin
  select * into s from public.player_stats where user_id = uid;
  select carrera into car from public.profiles where id = uid;
  select coalesce(sum(amount), 0) into wk from public.xp_events where user_id = uid and created_at > now() - interval '7 days';
  select count(*) + 1 into rk from (
    select e.user_id from public.xp_events e join public.profiles p on p.id = e.user_id
    where p.carrera = car and p.role = 'student' and e.created_at > now() - interval '7 days'
    group by e.user_id having sum(e.amount) > wk) t;
  select jsonb_build_object(
    'xp', coalesce(s.xp, 0),
    'streak', case when s.last_day >= public.today_ec() - 1 then s.streak else 0 end,
    'best_streak', coalesce(s.best_streak, 0),
    'played_today', s.last_day = public.today_ec(),
    'xp_week', wk, 'rank_week', case when wk > 0 then rk end,
    'sims', (select count(*) from public.game_runs where user_id = uid and kind = 'simulacro'),
    'best_general', (select max(a.score) from public.attempts a join public.simulacros m on m.id = a.simulacro_id where a.user_id = uid and m.kind = 'general' and a.finished_at is not null),
    'generals', (select count(*) from public.attempts a join public.simulacros m on m.id = a.simulacro_id where a.user_id = uid and m.kind = 'general' and a.finished_at is not null),
    'best_relampago', (select max(correct) from public.game_runs where user_id = uid and kind = 'relampago'),
    'best_relampago_score', (select max(score) from public.game_runs where user_id = uid and kind = 'relampago'),
    'relampagos', (select count(*) from public.game_runs where user_id = uid and kind = 'relampago'),
    'best_survival', (select max(correct) from public.game_runs where user_id = uid and kind = 'supervivencia'),
    'daily_count', (select count(*) from public.game_runs where user_id = uid and kind = 'diaria'),
    'daily_correct', (select count(*) from public.game_runs where user_id = uid and kind = 'diaria' and correct = 1),
    'contests', (select count(*) from public.game_runs where user_id = uid and kind = 'concurso'),
    'podiums', (select count(*) from public.game_runs where user_id = uid and kind = 'concurso' and (meta->>'rank')::int <= 3),
    'raffles_won', (select count(*) from public.raffles where winner_id = uid)
  ) into r;
  return r;
end $$;

-- ============ Ranking ============
create or replace function public.leaderboard(p_career text default null, p_period text default 'semana') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare car text; since timestamptz;
begin
  car := coalesce(p_career, (select carrera from public.profiles where id = auth.uid()));
  since := case p_period when 'total' then '-infinity'::timestamptz when 'mes' then now() - interval '30 days' else now() - interval '7 days' end;
  return coalesce((
    select jsonb_agg(x order by x.rank) from (
      select row_number() over (order by sum(e.amount) desc, min(e.created_at)) as rank,
        split_part(p.nombres, ' ', 1) || ' ' || left(p.apellidos, 1) || '.' as nombre,
        p.universidad, sum(e.amount)::int as xp, p.id = auth.uid() as yo
      from public.xp_events e join public.profiles p on p.id = e.user_id
      where p.carrera = car and p.role = 'student' and e.created_at > since
      group by p.id, p.nombres, p.apellidos, p.universidad
      order by xp desc limit 50) x), '[]'::jsonb);
end $$;

create or replace function public.university_cup(p_career text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare car text;
begin
  car := coalesce(p_career, (select carrera from public.profiles where id = auth.uid()));
  return coalesce((
    select jsonb_agg(x order by x.xp desc) from (
      select p.universidad, sum(e.amount)::int as xp, count(distinct p.id)::int as jugadores
      from public.xp_events e join public.profiles p on p.id = e.user_id
      where p.carrera = car and p.role = 'student' and p.universidad <> '' and e.created_at > now() - interval '30 days'
      group by p.universidad order by 2 desc limit 15) x), '[]'::jsonb);
end $$;

-- ============ MEDUCATORS Ferias: concursos en vivo ============
create table public.contests (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  career text not null references public.careers(code),
  title text not null,
  host_id uuid default auth.uid() references public.profiles(id) on delete set null,
  question_ids text[] not null,
  seconds_per_q int not null default 30 check (seconds_per_q between 10 and 180),
  state text not null default 'lobby' check (state in ('lobby', 'question', 'reveal', 'finished')),
  current_index int not null default -1,
  question_started_at timestamptz,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create table public.contest_players (
  contest_id uuid not null references public.contests(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  display_name text not null,
  universidad text not null default '',
  score int not null default 0,
  correct int not null default 0,
  streak int not null default 0,
  final_rank int,
  joined_at timestamptz not null default now(),
  primary key (contest_id, user_id)
);
create table public.contest_answers (
  contest_id uuid not null references public.contests(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  q_index int not null,
  option int not null,
  is_correct boolean not null,
  points int not null,
  answered_at timestamptz not null default now(),
  primary key (contest_id, user_id, q_index)
);
alter table public.contests enable row level security;
alter table public.contest_players enable row level security;
alter table public.contest_answers enable row level security;
create policy "concursos visibles" on public.contests for select to authenticated using (true);
create policy "concursos staff" on public.contests for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "jugadores visibles" on public.contest_players for select to authenticated using (true);
create policy "respuestas propias o staff" on public.contest_answers for select to authenticated using (user_id = (select auth.uid()) or (select public.is_staff()));

create or replace function public.join_contest(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); c public.contests; p public.profiles;
begin
  if uid is null then raise exception 'Inicia sesión'; end if;
  select * into c from public.contests where code = upper(trim(p_code)) and state <> 'finished';
  if c.id is null then raise exception 'Código no válido o el concurso ya terminó'; end if;
  select * into p from public.profiles where id = uid;
  insert into public.contest_players (contest_id, user_id, display_name, universidad)
    values (c.id, uid, split_part(p.nombres, ' ', 1) || ' ' || left(p.apellidos, 1) || '.', p.universidad)
    on conflict do nothing;
  return c.id;
end $$;

create or replace function public.answer_contest(p_contest uuid, p_index int, p_option int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); c public.contests; pl public.contest_players; ans int; ok boolean; frac numeric; pts int;
begin
  select * into c from public.contests where id = p_contest;
  if c.id is null or c.state <> 'question' or c.current_index <> p_index then return jsonb_build_object('ok', false, 'reason', 'cerrada'); end if;
  if now() > c.question_started_at + make_interval(secs => c.seconds_per_q + 1.5) then return jsonb_build_object('ok', false, 'reason', 'tiempo'); end if;
  select * into pl from public.contest_players where contest_id = p_contest and user_id = uid;
  if pl.user_id is null then return jsonb_build_object('ok', false, 'reason', 'no inscrito'); end if;
  select answer into ans from public.questions where id = c.question_ids[p_index + 1];
  ok := p_option = ans;
  frac := greatest(0, 1 - extract(epoch from now() - c.question_started_at) / c.seconds_per_q);
  pts := case when ok then 500 + round(500 * frac)::int + least(pl.streak, 5) * 50 else 0 end;
  insert into public.contest_answers (contest_id, user_id, q_index, option, is_correct, points)
    values (p_contest, uid, p_index, p_option, ok, pts) on conflict do nothing;
  if not found then return jsonb_build_object('ok', false, 'reason', 'ya respondiste'); end if;
  update public.contest_players set score = score + pts, correct = correct + case when ok then 1 else 0 end,
    streak = case when ok then streak + 1 else 0 end
    where contest_id = p_contest and user_id = uid;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.finish_contest(p_contest uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.contests; r record;
begin
  if not public.is_staff() then raise exception 'Solo para docentes'; end if;
  select * into c from public.contests where id = p_contest for update;
  if c.state = 'finished' then return; end if;
  update public.contests set state = 'finished', finished_at = now() where id = p_contest;
  for r in select user_id, correct, row_number() over (order by score desc, joined_at) as rk
           from public.contest_players where contest_id = p_contest loop
    update public.contest_players set final_rank = r.rk where contest_id = p_contest and user_id = r.user_id;
    insert into public.game_runs (user_id, career, kind, correct, total, score, meta)
      values (r.user_id, c.career, 'concurso', r.correct, coalesce(array_length(c.question_ids, 1), 0), 0, jsonb_build_object('contest_id', p_contest, 'rank', r.rk, 'title', c.title));
    perform public._grant_xp(r.user_id, r.correct * 10 + case r.rk when 1 then 100 when 2 then 60 when 3 then 40 else 10 end, 'MEDUCATORS Feria');
  end loop;
end $$;

-- ============ Sorteo de becas ============
create table public.raffles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  career text references public.careers(code),
  pool_size int not null default 0,
  winner_id uuid references public.profiles(id) on delete set null,
  winner_name text,
  winner_universidad text,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.raffles enable row level security;
create policy "sorteos staff" on public.raffles for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "sorteos ganados" on public.raffles for select to authenticated using (winner_id = (select auth.uid()));

-- ============ Tiempo real para las Ferias ============
alter publication supabase_realtime add table public.contests, public.contest_players, public.contest_answers;

-- ============ Permisos de funciones ============
revoke execute on function public._grant_xp(uuid, int, text) from public, anon, authenticated;
revoke execute on function public.on_attempt_finished() from public, anon, authenticated;
revoke execute on function public._daily_qid(text) from public, anon, authenticated;
revoke execute on function public.record_game(text, int, int, int, jsonb) from public, anon;
revoke execute on function public.daily_question() from public, anon;
revoke execute on function public.answer_daily(int) from public, anon;
revoke execute on function public.my_stats() from public, anon;
revoke execute on function public.leaderboard(text, text) from public, anon;
revoke execute on function public.university_cup(text) from public, anon;
revoke execute on function public.join_contest(text) from public, anon;
revoke execute on function public.answer_contest(uuid, int, int) from public, anon;
revoke execute on function public.finish_contest(uuid) from public, anon;
revoke execute on function public.random_questions(text, int, text) from public, anon;
grant execute on function public.record_game(text, int, int, int, jsonb), public.daily_question(), public.answer_daily(int),
  public.my_stats(), public.leaderboard(text, text), public.university_cup(text), public.join_contest(text),
  public.answer_contest(uuid, int, int), public.finish_contest(uuid), public.random_questions(text, int, text) to authenticated;
