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
