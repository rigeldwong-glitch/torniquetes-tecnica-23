-- ============================================================
-- Datos DEMO (8 alumnos / 5 tutores) — solo para probar.
-- Matrículas 2026001–2026008, sin guiones. Bórralos antes de
-- cargar la lista real de ~1,100 alumnos.
-- Ejecutar DESPUÉS de schema.sql, en el SQL Editor.
-- ============================================================

insert into public.tutors (name, telegram, link_code) values
  ('María González',  '@maria_gonzalez_demo',  'MARIA1'),
  ('Jorge Pérez',     '@jorge_perez_demo',     'JORGE1'),
  ('Lucía Hernández', '@lucia_hernandez_demo', 'LUCIA1'),
  ('Roberto Díaz',    '@roberto_diaz_demo',    'ROBERTO1'),
  ('Carmen Ruiz',     '@carmen_ruiz_demo',     'CARMEN1')
on conflict (link_code) do nothing;

insert into public.students (matricula, name, group_name, tutor_id, tutor_relationship) values
  ('2026001', 'Sofía González Pérez',   '1°A', (select id from public.tutors where link_code='MARIA1'),   'Madre'),
  ('2026002', 'Mateo Pérez González',   '3°B', (select id from public.tutors where link_code='JORGE1'),   'Padre'),
  ('2026003', 'Regina Hernández López', '2°A', (select id from public.tutors where link_code='LUCIA1'),   'Madre'),
  ('2026004', 'Diego Torres Hernández', '2°B', (select id from public.tutors where link_code='JORGE1'),   'Padre'),
  ('2026005', 'Fernanda González Pérez','1°B', (select id from public.tutors where link_code='MARIA1'),   'Madre'),
  ('2026006', 'Emiliano Ruiz Torres',   '2°A', (select id from public.tutors where link_code='CARMEN1'),  'Abuela'),
  ('2026007', 'Valeria Díaz Morales',   '3°A', (select id from public.tutors where link_code='ROBERTO1'), 'Padre'),
  ('2026008', 'Lucas Hernández Ruiz',   '1°A', (select id from public.tutors where link_code='LUCIA1'),   'Madre')
on conflict (matricula) do nothing;
