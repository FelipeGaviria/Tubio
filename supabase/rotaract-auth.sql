-- Rotaract Nuevo Medellín · cuentas y permisos
-- Pegar una sola vez en Supabase → SQL Editor → Run.
-- La tabla solo la lee y escribe el servidor de TuBio (con la llave secreta):
-- RLS activo y SIN políticas = nadie más puede tocarla, ni con la llave pública.

create table if not exists public.rotaract_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text unique not null,
  name text,
  birthday date,
  status text not null default 'pendiente' check (status in ('pendiente', 'activo', 'inactivo')),
  is_admin boolean not null default false,
  perms jsonb not null default '{}'::jsonb,
  member_id text,
  must_change_password boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.rotaract_profiles enable row level security;

-- Cada perfil pesa ~200 bytes: 20 personas no ocupan nada.

-- v2 (2026-12-03): cargo de cada cuenta por año rotario (se puede volver a correr todo el archivo sin problema).
alter table public.rotaract_profiles add column if not exists cargo text;
alter table public.rotaract_profiles add column if not exists cargo_period text;
-- Un cargo de junta = una sola persona por año rotario (Socio/a y Aspirante pueden repetirse).
create unique index if not exists rotaract_profiles_cargo_unico
  on public.rotaract_profiles (cargo, cargo_period)
  where cargo is not null and cargo not in ('Socio/a', 'Aspirante', 'Desarrollador') and status <> 'inactivo';
