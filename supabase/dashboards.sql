begin;
alter table public.reservations add column if not exists boxes jsonb not null default '[]',
 add column if not exists total integer not null default 0,
 add column if not exists seated_at timestamptz,
 add column if not exists paid_at timestamptz;
alter table public.restaurants add column if not exists sold_out integer[] not null default '{}';
alter table public.users add column if not exists disabled boolean not null default false;
create index if not exists reservation_service on public.reservations(restaurant_id,starts_at,status);
-- Give the existing demonstration accounts a common service schedule.
insert into public.restaurants(owner_id,name,neighborhood,cuisine,price_level)
select u.id,'Glazier Brooklyn','Brooklyn','Doughnuts',2 from public.users u
where u.email='owner@glazier.example' and u.role='restaurant_owner'
and not exists(select 1 from public.restaurants where owner_id=u.id);
insert into public.restaurant_staff(restaurant_id,user_id)
select r.id,s.id from public.restaurants r join public.users o on o.id=r.owner_id
cross join public.users s where o.email='owner@glazier.example' and s.email='staff@glazier.example'
and s.role='staff' and r.name='Glazier Brooklyn' on conflict do nothing;
insert into public.restaurant_hours(restaurant_id,weekday,opens_at,closes_at,capacity)
select r.id,d,'08:00','21:00',20 from public.restaurants r join public.users o on o.id=r.owner_id
cross join generate_series(0,6) d where o.email='owner@glazier.example' and r.name='Glazier Brooklyn'
and not exists(select 1 from public.restaurant_hours where restaurant_id=r.id);
-- Keep completed visits and reviews after the account is removed.
alter table public.reservations alter column diner_id drop not null;
alter table public.reviews alter column diner_id drop not null;
commit;
