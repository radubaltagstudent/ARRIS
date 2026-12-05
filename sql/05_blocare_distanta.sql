-- 05: blochează pornirea lucrării dacă tehnicianul e prea departe de adresă.
-- Se rulează o singură dată în Supabase → SQL Editor (nu șterge date).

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

select 'ok: regula de distanță este activă' as rezultat;
