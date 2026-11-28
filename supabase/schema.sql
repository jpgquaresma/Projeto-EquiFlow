-- =========================================================================
-- EQUIFLOW — ESQUEMA DE BASE DE DADOS POSTGRESQL (SUPABASE)
-- ARQUITETURA BANCÁRIA COM ROW LEVEL SECURITY (RLS) & RGPD COMPLIANT
-- =========================================================================

-- 1. EXTENSÕES
create extension if not exists "uuid-ossp";

-- 2. TABELA DE PERFIS DE UTILIZADORES (Sincronizada com auth.users)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  role text not null check (role in ('cavaleiro', 'tratador', 'ferrador', 'veterinario', 'admin', 'visitante')),
  name text not null,
  email text not null unique,
  phone text,
  avatar_url text,
  category text, -- 'Groom / Tratador', 'Ferrador', 'Veterinário / Emergência', 'Transporte', etc.
  region text default 'Lisboa & Tejo',
  city text default 'Lisboa',
  headline text,
  bio text,
  daily_rate numeric default 0,
  rate_unit text default 'dia',
  experience_years integer default 0,
  verified_identity boolean default false,
  verified_experience boolean default false,
  available_now boolean default true,
  emergency_ready boolean default false,
  rating numeric default 5.0,
  review_count integer default 0,
  completed_jobs integer default 0,
  is_vip boolean default false,
  vip_badge_text text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. TABELA DE CAVALOS & DIÁRIO DE TRABALHO
create table if not exists public.horses (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  breed text default 'Lusitano',
  birth_year integer,
  gender text default 'Macho / Castrado',
  discipline text default 'Obstáculos',
  chip_number text,
  passport_number text,
  photo_url text,
  stable_location text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. TABELA DE DIÁRIO CLÍNICO & MANEIO DE CAVALOS
create table if not exists public.daily_logs (
  id uuid default gen_random_uuid() primary key,
  horse_id uuid references public.horses(id) on delete cascade not null,
  author_id uuid references public.profiles(id) on delete cascade not null,
  log_date date not null default current_date,
  log_type text not null check (log_type in ('treino', 'ferragem', 'veterinario', 'alimentacao', 'concurso', 'observacao')),
  title text not null,
  notes text,
  completed boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. TABELA DE CONCURSOS E CALENDÁRIO OFICIAL (FEP / RFHE / FEI)
create table if not exists public.competitions (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  discipline text not null,
  location text not null,
  region text not null,
  dates text not null,
  organizer text not null,
  prize_money text,
  website text,
  description text,
  featured boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. TABELA DE PEDIDOS DE CONTRATAÇÃO & RESERVAS DE SERVIÇOS
create table if not exists public.bookings (
  id uuid default gen_random_uuid() primary key,
  rider_id uuid references public.profiles(id) on delete cascade not null,
  professional_id uuid references public.profiles(id) on delete cascade not null,
  service_category text not null,
  dates text not null,
  location text not null,
  competition_name text,
  total_price numeric not null default 0,
  platform_fee numeric not null default 0,
  net_payout numeric not null default 0,
  status text not null default 'pendente' check (status in ('pendente', 'confirmado', 'concluido', 'cancelado')),
  payment_method text default 'mbway', -- 'mbway', 'cartao', 'iban'
  payment_status text default 'autorizado' check (payment_status in ('pendente', 'autorizado', 'libertado', 'reembolsado')),
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 7. TABELA DE MENSAGENS DE CHAT EM TEMPO REAL (MENSAGENS PRIVADAS)
create table if not exists public.chat_messages (
  id uuid default gen_random_uuid() primary key,
  booking_id uuid references public.bookings(id) on delete cascade not null,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  recipient_id uuid references public.profiles(id) on delete cascade not null,
  message_text text not null,
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. TABELA DE LOGÍSTICA & TRANSPORTE DE CAVALOS (DGAV)
create table if not exists public.transport_rides (
  id uuid default gen_random_uuid() primary key,
  carrier_id uuid references public.profiles(id) on delete cascade not null,
  carrier_name text not null,
  dgav_licensed boolean default true,
  origin text not null,
  destination text not null,
  departure_date date not null,
  departure_time text default '07:00',
  return_date date,
  total_spots integer not null default 2,
  available_spots integer not null default 1,
  price_per_horse numeric not null,
  vehicle_type text not null,
  vehicle_model text,
  amenities text[],
  description text,
  status text default 'aberto' check (status in ('aberto', 'completo', 'concluido')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.transport_requests (
  id uuid default gen_random_uuid() primary key,
  rider_id uuid references public.profiles(id) on delete cascade not null,
  rider_name text not null,
  origin text not null,
  destination text not null,
  target_date text not null,
  horses_count integer not null default 1,
  budget text,
  notes text,
  status text default 'aberto' check (status in ('aberto', 'atribuido', 'concluido')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 9. TABELA DE BOLSA DE EMPREGO & ESTÁGIOS EQUESTRES (WORK)
create table if not exists public.job_offers (
  id uuid default gen_random_uuid() primary key,
  author_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  offer_type text not null check (offer_type in ('emprego', 'estagio', 'freelancer', 'working_student')),
  stable_name text not null,
  location text not null,
  salary text,
  description text not null,
  requirements text[],
  benefits text[],
  is_vip boolean default false,
  status text default 'ativo' check (status in ('ativo', 'preenchido', 'expirado')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- =========================================================================
-- SEGURANÇA MÁXIMA: ROW LEVEL SECURITY (RLS) & POLÍTICAS
-- =========================================================================

alter table public.profiles enable row level security;
alter table public.horses enable row level security;
alter table public.daily_logs enable row level security;
alter table public.competitions enable row level security;
alter table public.bookings enable row level security;
alter table public.chat_messages enable row level security;
alter table public.transport_rides enable row level security;
alter table public.transport_requests enable row level security;
alter table public.job_offers enable row level security;

-- POLÍTICAS: PROFILES
create policy "Perfis públicos podem ser consultados por qualquer utilizador autenticado ou anónimo"
  on public.profiles for select using (true);

create policy "Utilizadores só podem editar o seu próprio perfil"
  on public.profiles for update using (auth.uid() = id);

-- POLÍTICAS: HORSES
create policy "Proprietários têm controlo total sobre os seus cavalos"
  on public.horses for all using (auth.uid() = owner_id);

-- POLÍTICAS: DAILY LOGS
create policy "Apenas o dono do cavalo ou quem registou o diário pode aceder"
  on public.daily_logs for all using (
    auth.uid() = author_id or 
    auth.uid() in (select owner_id from public.horses where id = daily_logs.horse_id)
  );

-- POLÍTICAS: COMPETITIONS
create policy "Concursos são visíveis publicamente"
  on public.competitions for select using (true);

create policy "Apenas administradores podem gerir concursos oficiais"
  on public.competitions for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- POLÍTICAS: BOOKINGS (RESERVAS)
create policy "Apenas o cavaleiro ou o profissional contratado acedem à reserva"
  on public.bookings for all using (
    auth.uid() = rider_id or auth.uid() = professional_id or
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- POLÍTICAS: CHAT MESSAGES (MENSAGENS PRIVADAS)
create policy "Apenas o remetente e o destinatário podem ver e enviar mensagens"
  on public.chat_messages for select using (
    auth.uid() = sender_id or auth.uid() = recipient_id
  );

create policy "Utilizadores só podem enviar mensagens em que são os remetentes"
  on public.chat_messages for insert with check (
    auth.uid() = sender_id
  );

-- POLÍTICAS: TRANSPORT & JOBS
create policy "Viagens e vagas de transporte são visíveis publicamente"
  on public.transport_rides for select using (true);

create policy "Transportadores gerem as suas próprias viagens"
  on public.transport_rides for all using (auth.uid() = carrier_id);

create policy "Pedidos de transporte são visíveis publicamente"
  on public.transport_requests for select using (true);

create policy "Cavaleiros gerem os seus próprios pedidos de transporte"
  on public.transport_requests for all using (auth.uid() = rider_id);

create policy "Ofertas de emprego são visíveis publicamente"
  on public.job_offers for select using (true);

create policy "Centros hípicos gerem as suas ofertas de emprego"
  on public.job_offers for all using (auth.uid() = author_id);

-- =========================================================================
-- TRIGGER: CRIAÇÃO AUTOMÁTICA DE PERFIL NO REGISTO (AUTH HOOK)
-- =========================================================================

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'cavaleiro')
  );
  return new;
end;
$$ language plpgsql security definer;

-- Associar trigger ao registo no Supabase Auth
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =========================================================================
-- 10. TABELA DE CADASTROS MULTI-DISPOSITIVO (/api/registrations)
-- =========================================================================

create table if not exists public.registrations (
  id text primary key,
  name text not null,
  role text not null,
  sub_title text default '',
  email text not null default '',
  phone text not null default '',
  city text default '',
  region text default 'Lisboa & Tejo',
  avatar text default '',
  payment_method text default '',
  payment_verified boolean not null default false,
  identity_verified boolean not null default false,
  experience_verified boolean not null default false,
  is_vip boolean not null default false,
  registered_at text not null default '',
  created_at_iso timestamptz not null default timezone('utc'::text, now()),
  horses_count integer,
  access_status text not null default 'pendente' check (access_status in ('aprovado', 'pendente', 'bloqueado')),
  notes text,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_registrations_created_at_iso
  on public.registrations (created_at_iso desc);

drop index if exists public.idx_registrations_email_lower;
create unique index if not exists uniq_registrations_email_lower
  on public.registrations ((lower(email)))
  where email <> '';

create table if not exists public.app_state (
  key text primary key,
  value jsonb not null default 'false'::jsonb,
  updated_at timestamptz not null default timezone('utc'::text, now())
);

alter table public.registrations enable row level security;
alter table public.app_state enable row level security;
-- Sem políticas para anon/authenticated: acesso estritamente server-side via SUPABASE_SERVICE_ROLE_KEY.
