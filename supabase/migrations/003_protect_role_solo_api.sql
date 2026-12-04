create or replace function public.protect_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Solo restringe a usuarios de la app (anon/authenticated); el SQL Editor y el service role pueden cambiar roles
  if new.role is distinct from old.role
     and coalesce(auth.role(), '') in ('anon', 'authenticated')
     and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end $$;
revoke execute on function public.protect_role() from public, anon, authenticated;
