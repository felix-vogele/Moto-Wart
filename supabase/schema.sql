-- MotoWart – © 2026 Felix Vogele. All rights reserved.
-- ============================================================
-- MotoWart – Supabase-Schema (Postgres)
-- In Supabase: Dashboard -> SQL Editor -> diesen Inhalt einfügen -> Run
--
-- Die Datei ist wiederholt ausführbar: Sie legt ein neues Projekt an UND
-- bringt ein bestehendes Projekt (alte Version ohne Katalog-Tabellen) auf
-- den aktuellen Stand. Neue Modelle im Abschnitt "Katalog-Daten" ergänzen
-- und die Datei erneut ausführen — oder direkt im Table Editor eintragen.
-- ============================================================

-- ------------------------------------------------------------
-- Katalog: Motorrad-Modelle und ihre Wartungsintervalle
-- (für alle lesbar, ändern nur per SQL Editor / Table Editor)
-- ------------------------------------------------------------
create table if not exists public.bike_models (
  key text primary key,
  label text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.bike_model_parts (
  model_key text not null references public.bike_models(key) on update cascade on delete cascade,
  -- Erlaubte Teile = Schlüssel von PART_NAMES in shared/catalog.js
  part_id text not null check (part_id in ('oil', 'chain', 'chain_replace', 'brake_fluid', 'valve', 'tires')),
  every_km integer check (every_km > 0),
  every_months integer check (every_months > 0),
  primary key (model_key, part_id),
  check (every_km is not null or every_months is not null)
);

-- ------------------------------------------------------------
-- Katalog-Daten (Beispielwerte — vor dem öffentlichen Start mit den
-- Herstellerangaben abgleichen!)
-- ------------------------------------------------------------
insert into public.bike_models (key, label) values
  ('kawasaki-ninja-500', 'Kawasaki Ninja 500'),
  ('honda-cb500f', 'Honda CB500F'),
  ('yamaha-mt07', 'Yamaha MT-07')
on conflict (key) do update set label = excluded.label;

insert into public.bike_model_parts (model_key, part_id, every_km, every_months) values
  ('kawasaki-ninja-500', 'oil', 6000, 12),
  ('kawasaki-ninja-500', 'chain', 600, null),
  ('kawasaki-ninja-500', 'chain_replace', 18000, null),
  ('kawasaki-ninja-500', 'brake_fluid', null, 24),
  ('kawasaki-ninja-500', 'valve', 26000, null),
  ('kawasaki-ninja-500', 'tires', 8000, 60),

  ('honda-cb500f', 'oil', 8000, 12),
  ('honda-cb500f', 'chain', 500, null),
  ('honda-cb500f', 'chain_replace', 20000, null),
  ('honda-cb500f', 'brake_fluid', null, 24),
  ('honda-cb500f', 'valve', 24000, null),
  ('honda-cb500f', 'tires', 8000, 60),

  ('yamaha-mt07', 'oil', 10000, 12),
  ('yamaha-mt07', 'chain', 500, null),
  ('yamaha-mt07', 'chain_replace', 22000, null),
  ('yamaha-mt07', 'brake_fluid', null, 24),
  ('yamaha-mt07', 'valve', 42000, null),
  ('yamaha-mt07', 'tires', 8000, 60)
on conflict (model_key, part_id) do update
  set every_km = excluded.every_km, every_months = excluded.every_months;

-- ------------------------------------------------------------
-- Nutzerdaten
-- ------------------------------------------------------------

-- Beliebig viele Motorräder pro Nutzer. Jedes ist entweder ein Katalog-Modell
-- (model_key) oder ein eigenes, nicht gelistetes Modell (model_key = null,
-- Name in custom_label, Intervalle in custom_intervals).
create table if not exists public.bikes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  model_key text,
  km integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Upgrade: früher war nur ein Bike pro Nutzer erlaubt
alter table public.bikes drop constraint if exists bikes_user_id_key;
create index if not exists bikes_user_id_idx on public.bikes (user_id, created_at);

-- Upgrade älterer Installationen (dort war model_key Pflicht und ohne FK)
alter table public.bikes alter column model_key drop not null;
alter table public.bikes add column if not exists custom_label text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bikes_model_key_fkey') then
    alter table public.bikes
      add constraint bikes_model_key_fkey foreign key (model_key)
      references public.bike_models(key) on update cascade on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'bikes_custom_label_length') then
    alter table public.bikes
      add constraint bikes_custom_label_length check (char_length(custom_label) <= 80);
  end if;
end $$;

create index if not exists bikes_model_key_idx on public.bikes (model_key);

-- Eigene Wartungsintervalle für nicht gelistete Modelle
create table if not exists public.custom_intervals (
  bike_id uuid not null references public.bikes(id) on delete cascade,
  part_id text not null check (part_id in ('oil', 'chain', 'chain_replace', 'brake_fluid', 'valve', 'tires')),
  every_km integer check (every_km > 0),
  every_months integer check (every_months > 0),
  updated_at timestamptz not null default now(),
  primary key (bike_id, part_id),
  check (every_km is not null or every_months is not null)
);

-- Wartungsverlauf je Teil (oil, chain, valve, ...) pro Bike
create table if not exists public.service_history (
  id uuid primary key default gen_random_uuid(),
  bike_id uuid not null references public.bikes(id) on delete cascade,
  part_id text not null,
  km integer,
  service_date date,
  updated_at timestamptz not null default now(),
  unique (bike_id, part_id)
);

-- ------------------------------------------------------------
-- Zugriffsrechte + Row Level Security
-- ------------------------------------------------------------
grant select on public.bike_models, public.bike_model_parts to anon, authenticated;
grant select, insert, update, delete
  on public.bikes, public.custom_intervals, public.service_history to authenticated;
-- Nicht eingeloggte Besucher brauchen die Nutzerdaten-Tabellen gar nicht
-- (Supabase vergibt standardmäßig Rechte an anon; RLS würde ohnehin blocken).
revoke all on public.bikes, public.custom_intervals, public.service_history from anon;

alter table public.bike_models enable row level security;
alter table public.bike_model_parts enable row level security;
alter table public.bikes enable row level security;
alter table public.custom_intervals enable row level security;
alter table public.service_history enable row level security;

-- Katalog: alle dürfen lesen, niemand darf über die API schreiben
drop policy if exists "Catalog is readable" on public.bike_models;
create policy "Catalog is readable"
  on public.bike_models for select
  using (true);

drop policy if exists "Catalog parts are readable" on public.bike_model_parts;
create policy "Catalog parts are readable"
  on public.bike_model_parts for select
  using (true);

-- Nutzerdaten: jeder Nutzer sieht/ändert nur seine eigenen Daten.
-- (select auth.uid()) statt auth.uid(), damit Postgres den Wert nur einmal
-- pro Abfrage statt pro Zeile berechnet.
drop policy if exists "Users manage their own bike" on public.bikes;
create policy "Users manage their own bike"
  on public.bikes for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage intervals of their own bike" on public.custom_intervals;
create policy "Users manage intervals of their own bike"
  on public.custom_intervals for all
  using (exists (
    select 1 from public.bikes b
    where b.id = custom_intervals.bike_id and b.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.bikes b
    where b.id = custom_intervals.bike_id and b.user_id = (select auth.uid())
  ));

drop policy if exists "Users manage history of their own bike" on public.service_history;
create policy "Users manage history of their own bike"
  on public.service_history for all
  using (exists (
    select 1 from public.bikes b
    where b.id = service_history.bike_id and b.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.bikes b
    where b.id = service_history.bike_id and b.user_id = (select auth.uid())
  ));

-- ------------------------------------------------------------
-- Automatisches updated_at
-- ------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists bikes_set_updated_at on public.bikes;
create trigger bikes_set_updated_at
  before update on public.bikes
  for each row execute function public.set_updated_at();

drop trigger if exists custom_intervals_set_updated_at on public.custom_intervals;
create trigger custom_intervals_set_updated_at
  before update on public.custom_intervals
  for each row execute function public.set_updated_at();

drop trigger if exists service_history_set_updated_at on public.service_history;
create trigger service_history_set_updated_at
  before update on public.service_history
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- Konto löschen
-- ------------------------------------------------------------
-- Eingeloggte Nutzer dürfen nur ihr eigenes Konto löschen. Bikes, Intervalle
-- und Verlauf verschwinden per "on delete cascade" automatisch mit.
-- security definer ist nötig, weil normale Nutzer auth.users nicht ändern dürfen.
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
