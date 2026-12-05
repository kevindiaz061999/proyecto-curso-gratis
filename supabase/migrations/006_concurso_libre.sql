-- Concursos en modo LIBRE (asincrónico): cada estudiante juega a su hora; el docente cierra y salen los ganadores
alter table public.contests add column if not exists mode text not null default 'vivo' check (mode in ('vivo', 'libre'));
alter table public.contest_players
  add column if not exists q_order int[],
  add column if not exists current_q int not null default -1,
  add column if not exists q_started_at timestamptz,
  add column if not exists started_at timestamptz,
  add column if not exists finished_at timestamptz;

-- Avanza a la siguiente pregunta del jugador (la primera vez baraja el orden). Devuelve el índice real o -1 si terminó.
create or replace function public.libre_next(p_contest uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); c public.contests; pl public.contest_players; n int; ord int[]; pos int;
begin
  select * into c from public.contests where id = p_contest;
  if c.id is null or c.mode <> 'libre' then raise exception 'Concurso no válido'; end if;
  if c.state = 'finished' then return jsonb_build_object('index', -1, 'closed', true); end if;
  select * into pl from public.contest_players where contest_id = p_contest and user_id = uid for update;
  if pl.user_id is null then raise exception 'No estás inscrito'; end if;
  if pl.finished_at is not null then return jsonb_build_object('index', -1); end if;
  n := coalesce(array_length(c.question_ids, 1), 0);
  ord := pl.q_order;
  if ord is null then
    select array_agg(i order by random()) into ord from generate_series(0, n - 1) i;
  end if;
  -- Si la pregunta actual sigue en tiempo y no la respondió, no se salta (evita recargar para ver otra)
  if pl.current_q >= 0 and pl.q_started_at is not null
     and now() < pl.q_started_at + make_interval(secs => c.seconds_per_q)
     and not exists (select 1 from public.contest_answers where contest_id = p_contest and user_id = uid and q_index = ord[pl.current_q + 1]) then
    return jsonb_build_object('index', ord[pl.current_q + 1], 'pos', pl.current_q, 'started_at', pl.q_started_at, 'total', n);
  end if;
  pos := pl.current_q + 1;
  if pos >= n then
    update public.contest_players set finished_at = now(), q_order = ord where contest_id = p_contest and user_id = uid;
    return jsonb_build_object('index', -1);
  end if;
  update public.contest_players set q_order = ord, current_q = pos, q_started_at = now(), started_at = coalesce(started_at, now())
    where contest_id = p_contest and user_id = uid;
  return jsonb_build_object('index', ord[pos + 1], 'pos', pos, 'started_at', now(), 'total', n);
end $$;
revoke execute on function public.libre_next(uuid) from public, anon;
grant execute on function public.libre_next(uuid) to authenticated;

-- Responder: en vivo usa el reloj del concurso; en libre, el reloj de cada jugador.
create or replace function public.answer_contest(p_contest uuid, p_index int, p_option int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); c public.contests; pl public.contest_players; ans int; ok boolean; frac numeric; pts int; t0 timestamptz;
begin
  select * into c from public.contests where id = p_contest;
  select * into pl from public.contest_players where contest_id = p_contest and user_id = uid;
  if pl.user_id is null then return jsonb_build_object('ok', false, 'reason', 'no inscrito'); end if;
  if c.mode = 'libre' then
    if c.state = 'finished' or pl.q_order is null or pl.current_q < 0 or pl.q_order[pl.current_q + 1] <> p_index then
      return jsonb_build_object('ok', false, 'reason', 'cerrada');
    end if;
    t0 := pl.q_started_at;
  else
    if c.id is null or c.state <> 'question' or c.current_index <> p_index then return jsonb_build_object('ok', false, 'reason', 'cerrada'); end if;
    t0 := c.question_started_at;
  end if;
  if now() > t0 + make_interval(secs => c.seconds_per_q + 1.5) then return jsonb_build_object('ok', false, 'reason', 'tiempo'); end if;
  select answer into ans from public.questions where id = c.question_ids[p_index + 1];
  ok := p_option = ans;
  frac := greatest(0, 1 - extract(epoch from now() - t0) / c.seconds_per_q);
  pts := case when ok then 500 + round(500 * frac)::int + least(pl.streak, 5) * 50 else 0 end;
  insert into public.contest_answers (contest_id, user_id, q_index, option, is_correct, points)
    values (p_contest, uid, p_index, p_option, ok, pts) on conflict do nothing;
  if not found then return jsonb_build_object('ok', false, 'reason', 'ya respondiste'); end if;
  update public.contest_players set score = score + pts, correct = correct + case when ok then 1 else 0 end,
    streak = case when ok then streak + 1 else 0 end
    where contest_id = p_contest and user_id = uid;
  -- En libre solo decimos si acertó (la respuesta correcta se ve al cierre)
  return jsonb_build_object('ok', true, 'correct', ok, 'points', pts);
end $$;

-- Cerrar: desempate por aciertos y luego por quién terminó antes
create or replace function public.finish_contest(p_contest uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.contests; r record;
begin
  if not public.is_staff() then raise exception 'Solo para docentes'; end if;
  select * into c from public.contests where id = p_contest for update;
  if c.state = 'finished' then return; end if;
  update public.contests set state = 'finished', finished_at = now() where id = p_contest;
  for r in select user_id, correct, row_number() over (order by score desc, correct desc, coalesce(finished_at, 'infinity'::timestamptz), joined_at) as rk
           from public.contest_players where contest_id = p_contest loop
    update public.contest_players set final_rank = r.rk where contest_id = p_contest and user_id = r.user_id;
    insert into public.game_runs (user_id, career, kind, correct, total, score, meta)
      values (r.user_id, c.career, 'concurso', r.correct, coalesce(array_length(c.question_ids, 1), 0), 0, jsonb_build_object('contest_id', p_contest, 'rank', r.rk, 'title', c.title));
    perform public._grant_xp(r.user_id, r.correct * 10 + case r.rk when 1 then 100 when 2 then 60 when 3 then 40 else 10 end, 'MEDUCATORS Feria');
  end loop;
end $$;

-- En libre, las respuestas de los demás no deben verse hasta el cierre (ya está así: solo propias o staff)
