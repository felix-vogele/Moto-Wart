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
-- Katalog-Daten. Öl- und Ventil-Intervalle nach Herstellerangaben (EU-Handbücher,
-- teils über Sekundärquellen); Kette, Reifen und Kettensatz sind Richtwerte.
-- Vor dem öffentlichen Start mit den Handbüchern abgleichen!
-- ------------------------------------------------------------
insert into public.bike_models (key, label) values
  ('kawasaki-ninja-500', 'Kawasaki Ninja 500'),
  ('honda-cb500f', 'Honda CB500F'),
  ('yamaha-mt07', 'Yamaha MT-07'),
  ('ktm-390-duke', 'KTM 390 Duke (2024+)'),
  ('husqvarna-401', 'Husqvarna Svartpilen/Vitpilen 401 (2024+)'),
  ('kawasaki-z500', 'Kawasaki Z500'),
  ('honda-cb500-hornet', 'Honda CB500 Hornet'),
  ('yamaha-mt09', 'Yamaha MT-09 (2021+)'),
  ('kawasaki-z650', 'Kawasaki Z650'),
  ('kawasaki-z900', 'Kawasaki Z900'),
  ('honda-cb750-hornet', 'Honda CB750 Hornet'),
  ('triumph-trident-660', 'Triumph Trident 660'),
  ('suzuki-gsx-8s', 'Suzuki GSX-8S'),
  ('ktm-890-duke', 'KTM 890 Duke'),
  ('husqvarna-801', 'Husqvarna Svartpilen/Vitpilen 801'),
  ('bmw-r1300gs', 'BMW R 1300 GS'),
  ('yamaha-tenere-700', 'Yamaha Ténéré 700'),
  ('yamaha-tracer-7', 'Yamaha Tracer 7'),
  ('honda-africa-twin-1100', 'Honda Africa Twin 1100'),
  ('ktm-890-adventure', 'KTM 890 Adventure'),
  ('suzuki-v-strom-800', 'Suzuki V-Strom 800'),
  ('honda-rebel-500', 'Honda Rebel 500'),
  ('ducati-scrambler-800', 'Ducati Scrambler 800'),
  ('kawasaki-z900rs', 'Kawasaki Z900RS'),
  ('royal-enfield-interceptor-650', 'Royal Enfield Interceptor 650')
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
  ('yamaha-mt07', 'tires', 8000, 60),

  ('ktm-390-duke', 'oil', 10000, 12),
  ('ktm-390-duke', 'chain', 500, null),
  ('ktm-390-duke', 'chain_replace', 20000, null),
  ('ktm-390-duke', 'brake_fluid', null, 24),
  ('ktm-390-duke', 'valve', 20000, null),
  ('ktm-390-duke', 'tires', 8000, 60),
  ('husqvarna-401', 'oil', 10000, 12),
  ('husqvarna-401', 'chain', 500, null),
  ('husqvarna-401', 'chain_replace', 20000, null),
  ('husqvarna-401', 'brake_fluid', null, 24),
  ('husqvarna-401', 'valve', 20000, null),
  ('husqvarna-401', 'tires', 8000, 60),
  ('kawasaki-z500', 'oil', 6000, 12),
  ('kawasaki-z500', 'chain', 600, null),
  ('kawasaki-z500', 'chain_replace', 20000, null),
  ('kawasaki-z500', 'brake_fluid', null, 24),
  ('kawasaki-z500', 'valve', 26000, null),
  ('kawasaki-z500', 'tires', 8000, 60),
  ('honda-cb500-hornet', 'oil', 8000, 12),
  ('honda-cb500-hornet', 'chain', 500, null),
  ('honda-cb500-hornet', 'chain_replace', 20000, null),
  ('honda-cb500-hornet', 'brake_fluid', null, 24),
  ('honda-cb500-hornet', 'valve', 24000, null),
  ('honda-cb500-hornet', 'tires', 8000, 60),
  ('yamaha-mt09', 'oil', 10000, 12),
  ('yamaha-mt09', 'chain', 500, null),
  ('yamaha-mt09', 'chain_replace', 20000, null),
  ('yamaha-mt09', 'brake_fluid', null, 24),
  ('yamaha-mt09', 'valve', 40000, null),
  ('yamaha-mt09', 'tires', 8000, 60),
  ('kawasaki-z650', 'oil', 12000, 12),
  ('kawasaki-z650', 'chain', 600, null),
  ('kawasaki-z650', 'chain_replace', 20000, null),
  ('kawasaki-z650', 'brake_fluid', null, 24),
  ('kawasaki-z650', 'valve', 24000, null),
  ('kawasaki-z650', 'tires', 8000, 60),
  ('kawasaki-z900', 'oil', 12000, 12),
  ('kawasaki-z900', 'chain', 600, null),
  ('kawasaki-z900', 'chain_replace', 20000, null),
  ('kawasaki-z900', 'brake_fluid', null, 24),
  ('kawasaki-z900', 'valve', 24000, null),
  ('kawasaki-z900', 'tires', 8000, 60),
  ('honda-cb750-hornet', 'oil', 12000, 12),
  ('honda-cb750-hornet', 'chain', 500, null),
  ('honda-cb750-hornet', 'chain_replace', 20000, null),
  ('honda-cb750-hornet', 'brake_fluid', null, 24),
  ('honda-cb750-hornet', 'valve', 24000, null),
  ('honda-cb750-hornet', 'tires', 8000, 60),
  ('triumph-trident-660', 'oil', 16000, 12),
  ('triumph-trident-660', 'chain', 500, null),
  ('triumph-trident-660', 'chain_replace', 20000, null),
  ('triumph-trident-660', 'brake_fluid', null, 24),
  ('triumph-trident-660', 'valve', 32000, null),
  ('triumph-trident-660', 'tires', 8000, 60),
  ('suzuki-gsx-8s', 'oil', 6000, 12),
  ('suzuki-gsx-8s', 'chain', 1000, null),
  ('suzuki-gsx-8s', 'chain_replace', 20000, null),
  ('suzuki-gsx-8s', 'brake_fluid', null, 24),
  ('suzuki-gsx-8s', 'valve', 24000, null),
  ('suzuki-gsx-8s', 'tires', 8000, 60),
  ('ktm-890-duke', 'oil', 15000, 12),
  ('ktm-890-duke', 'chain', 500, null),
  ('ktm-890-duke', 'chain_replace', 20000, null),
  ('ktm-890-duke', 'brake_fluid', null, 24),
  ('ktm-890-duke', 'valve', 30000, null),
  ('ktm-890-duke', 'tires', 8000, 60),
  ('husqvarna-801', 'oil', 15000, 12),
  ('husqvarna-801', 'chain', 500, null),
  ('husqvarna-801', 'chain_replace', 20000, null),
  ('husqvarna-801', 'brake_fluid', null, 24),
  ('husqvarna-801', 'valve', 30000, null),
  ('husqvarna-801', 'tires', 8000, 60),
  ('bmw-r1300gs', 'oil', 10000, 12),
  ('bmw-r1300gs', 'brake_fluid', null, 24),
  ('bmw-r1300gs', 'valve', 20000, null),
  ('bmw-r1300gs', 'tires', 8000, 60),
  ('yamaha-tenere-700', 'oil', 10000, 12),
  ('yamaha-tenere-700', 'chain', 500, null),
  ('yamaha-tenere-700', 'chain_replace', 20000, null),
  ('yamaha-tenere-700', 'brake_fluid', null, 24),
  ('yamaha-tenere-700', 'valve', 40000, null),
  ('yamaha-tenere-700', 'tires', 8000, 60),
  ('yamaha-tracer-7', 'oil', 10000, 12),
  ('yamaha-tracer-7', 'chain', 500, null),
  ('yamaha-tracer-7', 'chain_replace', 20000, null),
  ('yamaha-tracer-7', 'brake_fluid', null, 24),
  ('yamaha-tracer-7', 'valve', 42000, null),
  ('yamaha-tracer-7', 'tires', 8000, 60),
  ('honda-africa-twin-1100', 'oil', 10000, 12),
  ('honda-africa-twin-1100', 'chain', 500, null),
  ('honda-africa-twin-1100', 'chain_replace', 20000, null),
  ('honda-africa-twin-1100', 'brake_fluid', null, 24),
  ('honda-africa-twin-1100', 'valve', 24000, null),
  ('honda-africa-twin-1100', 'tires', 8000, 60),
  ('ktm-890-adventure', 'oil', 15000, 12),
  ('ktm-890-adventure', 'chain', 500, null),
  ('ktm-890-adventure', 'chain_replace', 20000, null),
  ('ktm-890-adventure', 'brake_fluid', null, 24),
  ('ktm-890-adventure', 'valve', 30000, null),
  ('ktm-890-adventure', 'tires', 8000, 60),
  ('suzuki-v-strom-800', 'oil', 6000, 12),
  ('suzuki-v-strom-800', 'chain', 1000, null),
  ('suzuki-v-strom-800', 'chain_replace', 20000, null),
  ('suzuki-v-strom-800', 'brake_fluid', null, 24),
  ('suzuki-v-strom-800', 'valve', 24000, null),
  ('suzuki-v-strom-800', 'tires', 8000, 60),
  ('honda-rebel-500', 'oil', 12000, 12),
  ('honda-rebel-500', 'chain', 500, null),
  ('honda-rebel-500', 'chain_replace', 20000, null),
  ('honda-rebel-500', 'brake_fluid', null, 24),
  ('honda-rebel-500', 'valve', 24000, null),
  ('honda-rebel-500', 'tires', 8000, 60),
  ('ducati-scrambler-800', 'oil', 12000, 12),
  ('ducati-scrambler-800', 'chain', 500, null),
  ('ducati-scrambler-800', 'chain_replace', 20000, null),
  ('ducati-scrambler-800', 'brake_fluid', null, 24),
  ('ducati-scrambler-800', 'valve', 12000, null),
  ('ducati-scrambler-800', 'tires', 8000, 60),
  ('kawasaki-z900rs', 'oil', 12000, 12),
  ('kawasaki-z900rs', 'chain', 600, null),
  ('kawasaki-z900rs', 'chain_replace', 20000, null),
  ('kawasaki-z900rs', 'brake_fluid', null, 24),
  ('kawasaki-z900rs', 'valve', 24000, null),
  ('kawasaki-z900rs', 'tires', 8000, 60),
  ('royal-enfield-interceptor-650', 'oil', 10000, 12),
  ('royal-enfield-interceptor-650', 'chain', 500, null),
  ('royal-enfield-interceptor-650', 'chain_replace', 20000, null),
  ('royal-enfield-interceptor-650', 'brake_fluid', null, 24),
  ('royal-enfield-interceptor-650', 'valve', 10000, 12),
  ('royal-enfield-interceptor-650', 'tires', 8000, 60)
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
