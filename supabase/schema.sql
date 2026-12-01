-- ============================================================
-- Control de Acceso Torniquetes — esquema Supabase (Postgres)
-- Ejecutar en Supabase Dashboard -> SQL Editor -> New query.
-- La RF de Dahua abre el torniquete (sistema aparte); el QR
-- SOLO registra asistencia. Notificaciones SOLO por Telegram.
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- Tutores ----------
-- Solo Telegram: @usuario o chat ID. Sin WhatsApp, sin portal web.
create table if not exists public.tutors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  telegram text,                 -- p. ej. @maria_gonzalez (puede ser null al inicio)
  telegram_chat_id text,         -- se llena cuando el tutor manda /start al bot
  link_code text unique,         -- código para vincular: /start <link_code>
  created_at timestamptz not null default now()
);

-- ---------- Alumnos ----------
-- matricula = código QR, sin guiones ni espacios (2026001).
-- tutor_relationship es POR ALUMNO: el mismo tutor puede ser
-- Madre de un alumno y Tía de otro.
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  matricula text not null unique,
  name text not null,
  group_name text not null default '',
  photo_url text,
  tutor_id uuid references public.tutors(id) on delete set null,
  tutor_relationship text check (
    tutor_relationship is null or tutor_relationship in
    ('Madre','Padre','Abuela','Abuelo','Tía','Tío','Hermana','Hermano','Otro')
  ),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint tutor_relationship_required
    check (tutor_id is null or tutor_relationship is not null)
);

-- ---------- Movimientos (entradas/salidas) ----------
create table if not exists public.movements (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  turnstile int not null check (turnstile between 1 and 4),
  type text not null check (type in ('entrada','salida')),
  created_at timestamptz not null default now()
);
create index if not exists idx_movements_student_created
  on public.movements (student_id, created_at desc);
create index if not exists idx_movements_created
  on public.movements (created_at desc);

-- ---------- Avisos a tutores (solo Telegram) ----------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  tutor_id uuid references public.tutors(id) on delete set null,
  channel text not null default 'telegram'
    check (channel = 'telegram'),
  status text not null check (status in (
    'telegram_enviado', 'telegram_simulado', 'sin_telegram', 'sin_entregar'
  )),
  message text not null default '',
  telegram_chat_id text,
  error text,
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_created
  on public.notifications (created_at desc);

-- ---------- Storage: fotos de alumnos ----------
-- Crear el bucket en Dashboard -> Storage -> New bucket "fotos-alumnos" (público).
-- O con SQL (si el proyecto lo permite):
-- insert into storage.buckets (id, name, public)
-- values ('fotos-alumnos', 'fotos-alumnos', true)
-- on conflict (id) do nothing;

-- ============================================================
-- RLS — NOTAS IMPORTANTES
-- Esta app es un kiosco interno (PCs de los torniquetes + admin
-- de la escuela). Para que funcione sin un sistema de login
-- propio en la v1, se habilita RLS con políticas permisivas
-- para lectura con anon key y escritura SOLO vía service role
-- (las API routes usan SUPABASE_SERVICE_ROLE_KEY).
-- Si la escuela quiere login de administrador, añade
-- Supabase Auth y restringe estas políticas a usuarios
-- autenticados con rol admin. No expongas nunca la service
-- key en el navegador.
-- ============================================================
alter table public.tutors enable row level security;
alter table public.students enable row level security;
alter table public.movements enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "lectura anonima" on public.tutors;
drop policy if exists "lectura anonima" on public.students;
drop policy if exists "lectura anonima" on public.movements;
drop policy if exists "lectura anonima" on public.notifications;

create policy "lectura anonima" on public.tutors
  for select using (true);
create policy "lectura anonima" on public.students
  for select using (true);
create policy "lectura anonima" on public.movements
  for select using (true);
create policy "lectura anonima" on public.notifications
  for select using (true);
-- Sin políticas de insert/update/delete para anon: las escrituras
-- pasan por las API routes con service role (bypass RLS).
