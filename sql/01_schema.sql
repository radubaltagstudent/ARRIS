-- =====================================================================
-- 01 — SCHEMA (tabele, funcții ajutătoare, trigger-e)
-- Rulează după 00 (dacă a fost cazul). Se rulează O SINGURĂ DATĂ.
-- Stări lucrare: programata, in_lucru, semnata, facturata, incasata, finalizata
-- =====================================================================
create extension if not exists pgcrypto;

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  nume text not null,
  cui text,
  created_at timestamptz not null default now()
);

-- profilul utilizatorului; id = id-ul din Authentication → Users
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  rol text not null check (rol in ('owner','technician')),
  nume text not null,
  telefon text,
  email text,
  created_at timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  nume text not null,
  telefon text,
  adresa text,
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now()
);

create table public.price_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  denumire text not null,
  tip text not null check (tip in ('piesa','manopera','deplasare')),
  unitate text not null check (unitate in ('buc','m','ora','lucrare','deplasare')),
  pret numeric(10,2) not null,
  tva numeric(4,2) not null default 21,
  sinonime text,
  unique (company_id, denumire)
);

create table public.checklist_templates (
  id bigserial primary key,
  company_id uuid not null references public.companies(id) on delete cascade,
  tip_lucrare text not null check (tip_lucrare in ('revizie','reparatie','montaj','verificare')),
  nr int not null,
  pas text not null
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  technician_id uuid references public.users(id) on delete set null,
  descriere text,
  adresa text,
  lat double precision,
  lng double precision,
  tip_lucrare text not null default 'reparatie'
    check (tip_lucrare in ('revizie','reparatie','montaj','verificare')),
  programat_la timestamptz,
  necesita_factura boolean not null default true,
  status text not null default 'programata'
    check (status in ('programata','in_lucru','semnata','facturata','incasata','finalizata')),
  dictare_text text,
  checklist jsonb not null default '[]'::jsonb,
  started_at timestamptz,
  finished_at timestamptz,
  arrival_lat double precision,
  arrival_lng double precision,
  arrival_dist_m integer,
  in_afara_zonei boolean not null default false,
  observatii text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.job_photos (
  id uuid primary key,
  job_id uuid not null references public.jobs(id) on delete cascade,
  tip text not null check (tip in ('inainte','dupa')),
  url text not null,
  created_at timestamptz not null default now()
);

create table public.job_lines (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  price_item_id uuid references public.price_items(id) on delete set null,
  denumire text not null,
  cantitate numeric(10,2) not null default 1,
  pret numeric(10,2) not null,
  tva numeric(4,2) not null default 21,
  sursa text not null default 'manual' check (sursa in ('dictare','manual')),
  incert boolean not null default false
);

-- semnătura se păstrează ca SVG (text), desenată cu degetul
create table public.signatures (
  job_id uuid primary key references public.jobs(id) on delete cascade,
  svg text not null,
  semnat_la timestamptz not null default now()
);

create table public.locations (
  id uuid primary key,
  company_id uuid not null,
  technician_id uuid not null references public.users(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete set null,
  lat double precision not null,
  lng double precision not null,
  accuracy real,
  created_at timestamptz not null default now()
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  job_id uuid not null unique references public.jobs(id) on delete cascade,
  numar text not null,
  total numeric(10,2) not null,
  status text not null default 'emisa' check (status in ('emisa','incasata')),
  created_at timestamptz not null default now()
);

create index jobs_company_status_idx on public.jobs (company_id, status);
create index jobs_tech_idx on public.jobs (technician_id);
create index lines_job_idx on public.job_lines (job_id);
create index photos_job_idx on public.job_photos (job_id);
create index loc_tech_time_idx on public.locations (technician_id, created_at desc);

-- ------------------------------------------------------------------
-- Funcții ajutătoare (folosite de regulile de acces)
-- ------------------------------------------------------------------
create or replace function public.my_company() returns uuid
language sql stable security definer set search_path = public as
$$ select company_id from public.users where id = auth.uid() $$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select rol from public.users where id = auth.uid() $$;

-- lucrarea poate fi VĂZUTĂ de utilizatorul curent
create or replace function public.job_visible(j uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (
     select 1 from public.jobs x
     where x.id = j and x.company_id = public.my_company()
       and (public.my_role() = 'owner' or x.technician_id = auth.uid())) $$;

-- lucrarea poate fi MODIFICATĂ: patronul oricând, tehnicianul doar cât nu e facturată
create or replace function public.job_editable(j uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (
     select 1 from public.jobs x
     where x.id = j and x.company_id = public.my_company()
       and (public.my_role() = 'owner'
            or (x.technician_id = auth.uid()
                and x.status in ('programata','in_lucru','semnata')))) $$;

grant execute on function public.my_company() to authenticated;
grant execute on function public.my_role() to authenticated;
grant execute on function public.job_visible(uuid) to authenticated;
grant execute on function public.job_editable(uuid) to authenticated;

-- ------------------------------------------------------------------
-- Trigger: protejează coloanele pe care tehnicianul nu are voie să le schimbe
-- ------------------------------------------------------------------
-- distanța în metri între două puncte (haversine)
create or replace function public.dist_m(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))
$$;

create or replace function public.jobs_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role() = 'technician' then
    if new.status not in ('programata','in_lucru','semnata') then
      raise exception 'Tehnicianul nu poate seta starea %', new.status;
    end if;
    if old.status = 'semnata' and new.status <> 'semnata' then
      raise exception 'O lucrare semnată nu mai poate fi redeschisă';
    end if;
    -- nu poți porni lucrarea dacă ești prea departe de adresă (aplicația blochează la 200 m; serverul are marjă pentru precizia GPS)
    if old.status = 'programata' and new.status = 'in_lucru' and old.lat is not null and old.lng is not null then
      if new.arrival_lat is null or new.arrival_lng is null then
        raise exception 'Nu poți porni lucrarea fără locația ta.';
      end if;
      if public.dist_m(new.arrival_lat, new.arrival_lng, old.lat, old.lng) > 500 then
        raise exception 'Ești prea departe de adresa lucrării.';
      end if;
    end if;
    new.company_id := old.company_id;
    new.client_id := old.client_id;
    new.technician_id := old.technician_id;
    new.descriere := old.descriere;
    new.adresa := old.adresa;
    new.lat := old.lat;
    new.lng := old.lng;
    new.tip_lucrare := old.tip_lucrare;
    new.programat_la := old.programat_la;
    new.necesita_factura := old.necesita_factura;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger jobs_guard_trg before update on public.jobs
for each row execute function public.jobs_guard();

-- completează company_id la locații (tehnicianul nu îl trimite)
create or replace function public.locations_fill() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select company_id into new.company_id from public.users where id = new.technician_id;
  return new;
end $$;

create trigger locations_fill_trg before insert on public.locations
for each row execute function public.locations_fill();

-- ------------------------------------------------------------------
-- Pagina publică a clientului (link fără cont): doar prin funcții
-- ------------------------------------------------------------------
create or replace function public.raport_public(p_job uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'job', to_jsonb(j) - 'dictare_text' - 'observatii',
    'firma', (select nume from public.companies where id = j.company_id),
    'client', (select jsonb_build_object('nume', c.nume, 'adresa', c.adresa)
               from public.clients c where c.id = j.client_id),
    'tehnician', (select nume from public.users where id = j.technician_id),
    'linii', coalesce((select jsonb_agg(to_jsonb(l)) from public.job_lines l where l.job_id = j.id), '[]'::jsonb),
    'poze', coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at) from public.job_photos p where p.job_id = j.id), '[]'::jsonb),
    'semnatura', (select to_jsonb(s) from public.signatures s where s.job_id = j.id),
    'factura', (select to_jsonb(i) from public.invoices i where i.job_id = j.id)
  )
  from public.jobs j where j.id = p_job
$$;

-- DEMO: butonul „Plătește online” de pe pagina clientului marchează lucrarea încasată
create or replace function public.plata_demo(p_job uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.jobs set status = 'incasata' where id = p_job and status = 'facturata';
  update public.invoices set status = 'incasata' where job_id = p_job;
end $$;

grant execute on function public.raport_public(uuid) to anon, authenticated;
grant execute on function public.plata_demo(uuid) to anon, authenticated;
