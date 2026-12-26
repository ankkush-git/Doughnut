begin;
-- Keep completed visits and reviews after the account is removed.
alter table public.reservations alter column diner_id drop not null;
alter table public.reviews alter column diner_id drop not null;
commit;
