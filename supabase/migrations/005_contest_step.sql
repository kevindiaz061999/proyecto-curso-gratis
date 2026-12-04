-- Avanzar un concurso usando la hora del servidor (evita desfases con el reloj del proyector)
create or replace function public.contest_step(p_contest uuid, p_state text, p_index int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'Solo para docentes'; end if;
  if p_state not in ('lobby', 'question', 'reveal') then raise exception 'Estado no válido'; end if;
  update public.contests
    set state = p_state, current_index = p_index,
        question_started_at = case when p_state = 'question' then now() else question_started_at end
    where id = p_contest and state <> 'finished';
end $$;
revoke execute on function public.contest_step(uuid, text, int) from public, anon;
grant execute on function public.contest_step(uuid, text, int) to authenticated;

-- Hora del servidor para sincronizar los cronómetros
create or replace function public.server_now() returns timestamptz language sql stable set search_path = '' as $$ select now() $$;
grant execute on function public.server_now() to authenticated;
