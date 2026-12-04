# MEDUCATORS · La academia del futuro

App web instalable (PWA) en **meducators.study**:

- Portada con 5 carreras: Medicina, Enfermería, Odontología, Psicología y Psicología Clínica.
- **Simulacros gratuitos CACES 2027** (generales y mini por componente) con progreso guardado en la nube.
- **MEDUCATORS Ferias**: concursos, mini simulacros de concurso y sorteo de becas (fase 2).
- Registro con correo + contraseña, WhatsApp, universidad, semestre y fecha del CACES (mayo u octubre 2027).
- **Panel /admin** para administradores y docentes: inscritos, avance, resultados, exportar contactos, editar y aprobar preguntas, crear simulacros.

## Tecnología

- Vite + React, `vite-plugin-pwa`.
- Supabase (Postgres + Auth). Esquema en `supabase/migrations/`.
- Netlify (`netlify.toml`).

## Variables de entorno

```
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_KEY=sb_publishable_...
```

## Banco de preguntas

- `data-src/{med,enf,odo}.json`: banco 2026 (simulacros finales).
- `data-src/psicologia-ia.mjs`: primer lote de Psicología y Psicología Clínica, **borradores redactados con IA** que un docente debe aprobar en el panel.
- `npm run seed` genera `supabase/seed/*.sql` para cargarlos.

## Hacer administrador a alguien

Desde el panel (si ya eres admin): Estudiantes → abrir estudiante → “Hacer admin/docente”.
El primer admin se crea por SQL:

```sql
update public.profiles set role = 'admin' where correo = 'tu-correo@ejemplo.com';
```
