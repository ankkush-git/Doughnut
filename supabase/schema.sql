begin;
create extension if not exists "pgcrypto";
create type public.app_role as enum ('diner', 'restaurant_owner', 'staff', 'admin');
create table public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null check(email=lower(email)),
  password_hash text not null,
  full_name text,
  role public.app_role not null default 'diner',
  created_at timestamptz not null default now()
);
create table public.restaurants (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.users(id),
  name text not null, neighborhood text not null, cuisine text not null, price_level smallint not null check(price_level between 1 and 4),
  description text, image_url text, is_active boolean not null default true, created_at timestamptz not null default now()
);
create table public.reservations (
  id uuid primary key default gen_random_uuid(), diner_id uuid not null references public.users(id), restaurant_id uuid not null references public.restaurants(id),
  starts_at timestamptz not null, party_size smallint not null check(party_size between 1 and 20),
  status text not null default 'confirmed' check(status in ('pending','confirmed','cancelled','completed','no_show')),
  notes text, created_at timestamptz not null default now()
);
create table public.restaurant_staff (restaurant_id uuid references public.restaurants(id) on delete cascade, user_id uuid references public.users(id) on delete cascade, primary key(restaurant_id,user_id));
create table public.restaurant_hours (id uuid primary key default gen_random_uuid(), restaurant_id uuid not null references public.restaurants(id) on delete cascade, weekday smallint not null check(weekday between 0 and 6), opens_at time not null, closes_at time not null, slot_minutes smallint not null default 30, capacity smallint not null default 8, unique(restaurant_id,weekday,opens_at));
create table public.reviews (id uuid primary key default gen_random_uuid(), diner_id uuid not null references public.users(id), restaurant_id uuid not null references public.restaurants(id), reservation_id uuid references public.reservations(id), rating smallint not null check(rating between 1 and 5), body text, created_at timestamptz not null default now(), unique(diner_id,reservation_id));
create table public.saved_restaurants (diner_id uuid references public.users(id) on delete cascade, restaurant_id uuid references public.restaurants(id) on delete cascade, created_at timestamptz not null default now(), primary key(diner_id,restaurant_id));
create index reservations_restaurant_time_idx on public.reservations(restaurant_id,starts_at) where status in ('pending','confirmed');
create index reservations_diner_idx on public.reservations(diner_id,starts_at desc);

create table public.login_sessions(id uuid primary key,user_id uuid not null references public.users(id) on delete cascade,expires_at timestamptz not null);
create table public.login_limits(email text primary key,started timestamptz not null,count integer not null);
alter table public.users enable row level security;
revoke all on public.users from anon, authenticated, public;
alter table public.restaurants enable row level security;
revoke all on public.restaurants from anon, authenticated, public;
alter table public.reservations enable row level security;
revoke all on public.reservations from anon, authenticated, public;
alter table public.restaurant_staff enable row level security;
revoke all on public.restaurant_staff from anon, authenticated, public;
alter table public.restaurant_hours enable row level security;
revoke all on public.restaurant_hours from anon, authenticated, public;
alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated, public;
alter table public.saved_restaurants enable row level security;
revoke all on public.saved_restaurants from anon, authenticated, public;
alter table public.login_sessions enable row level security;
revoke all on public.login_sessions from anon, authenticated, public;
alter table public.login_limits enable row level security;
revoke all on public.login_limits from anon, authenticated, public;
commit;
