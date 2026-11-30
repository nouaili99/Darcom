-- TuniService Pro PostgreSQL Schema for Supabase (Architecture & Auth Upgrade)

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Profiles table
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  phone text unique not null,
  role text check (role in ('customer', 'provider', 'admin')) default 'customer',
  governorate text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Provider details table with automatic welcome balance
create table public.provider_details (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  categories text[] not null,
  track text check (track in ('estimated_range', 'inspection_quote')) not null,
  is_verified boolean default false,
  is_available_now boolean default true,
  is_boosted boolean default false,
  avg_response_minutes integer default 15,
  punctuality_rate numeric(5,2) default 95.00,
  completed_jobs_count integer default 0,
  rating numeric(3,2) default 5.00,
  lead_credits integer default 10,
  wallet_balance_tnd numeric(10,2) default 20.00, -- Automatic welcome bonus
  false_cancellation_flags_count integer default 0,
  tier text check (tier in ('free', 'pro', 'enterprise')) default 'free',
  bio jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Wallet transactions table
create table public.wallet_transactions (
  id uuid primary key default uuid_generate_v4(),
  provider_id uuid references public.provider_details(id) on delete cascade not null,
  type text check (type in ('welcome_bonus', 'topup_gateway', 'topup_transfer', 'lead_fee', 'subscription')) not null,
  amount_tnd numeric(10,2) not null,
  status text check (status in ('pending', 'completed', 'rejected')) default 'pending',
  reference_code text,
  proof_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Services catalog
create table public.services_catalog (
  id text primary key,
  name jsonb not null,
  category_track text not null,
  base_min_tnd numeric(10,2),
  base_max_tnd numeric(10,2),
  description jsonb
);

-- Service orders table
create table public.orders (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid references public.profiles(id),
  customer_name text not null,
  customer_phone text not null,
  governorate text not null,
  address text not null,
  category_id text not null,
  track text not null,
  urgency text check (urgency in ('urgent', 'scheduled')) not null,
  scheduled_date_time timestamp with time zone,
  description text not null,
  photo_url text,
  ai_diagnosis jsonb,
  status text check (status in ('pending_dispatch', 'accepted', 'in_progress', 'completed', 'disputed_cancellation', 'cancelled')) default 'pending_dispatch',
  assigned_provider_id uuid references public.provider_details(id),
  eta_minutes integer,
  phone_revealed boolean default false,
  acceptance_fee_tnd numeric(10,2) default 3.00,
  rating integer check (rating between 1 and 5),
  review_comment text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  completed_at timestamp with time zone
);

-- Platform settings table (Welcome bonus, fees, admin config)
create table public.platform_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Trigger function for automatic provider welcome bonus
create or replace function public.handle_new_provider_wallet()
returns trigger as $$
begin
  if new.role = 'provider' then
    insert into public.provider_details (user_id, categories, track, wallet_balance_tnd)
    values (new.id, array['plumbing'], 'estimated_range', 20.00);
    
    insert into public.wallet_transactions (provider_id, type, amount_tnd, status)
    select id, 'welcome_bonus', 20.00, 'completed'
    from public.provider_details where user_id = new.id;
  end if;
  return new;
end;
$$ language plpgsql security definer;

-- Row Level Security (RLS) policies
alter table public.profiles enable row level security;
alter table public.provider_details enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.services_catalog enable row level security;
alter table public.orders enable row level security;
alter table public.platform_settings enable row level security;

create policy "Public profiles viewable." on public.profiles for select using (true);
create policy "Providers viewable." on public.provider_details for select using (true);
create policy "Wallet transactions viewable." on public.wallet_transactions for select using (true);
create policy "Services catalog viewable." on public.services_catalog for select using (true);
create policy "Orders viewable." on public.orders for select using (true);
create policy "Orders insert." on public.orders for insert with check (true);
create policy "Orders update." on public.orders for update using (true);

create policy "Platform settings viewable by everyone" on public.platform_settings for select using (true);
create policy "Platform settings editable only by admin" on public.platform_settings for all using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid() and profiles.role = 'admin'
  )
);
