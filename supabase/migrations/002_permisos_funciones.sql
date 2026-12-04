-- Funciones de trigger: nadie las llama por la API
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_role() from public, anon, authenticated;
-- Resumen del panel: solo usuarios con sesión (dentro valida que sea staff)
revoke execute on function public.admin_resumen() from public, anon;
grant execute on function public.admin_resumen() to authenticated;
-- my_role / is_staff / is_admin se usan en las políticas RLS y solo revelan el rol propio: se mantienen.
