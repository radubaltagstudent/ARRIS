-- =====================================================================
-- 04 — VERIFICĂ ȘI REPARĂ STOCAREA POZELOR (se poate rula de câte ori e nevoie)
-- Dacă pozele din aplicație rămân „eșuate”, rulează acest fișier în SQL Editor.
-- =====================================================================

-- 1) Repară: bucket-ul public „fotografii” și politicile pentru utilizatori autentificați
insert into storage.buckets (id, name, public) values ('fotografii', 'fotografii', true)
on conflict (id) do update set public = true;

drop policy if exists foto_insert on storage.objects;
drop policy if exists foto_update on storage.objects;
drop policy if exists foto_select on storage.objects;
create policy foto_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'fotografii');
create policy foto_update on storage.objects for update to authenticated
  using (bucket_id = 'fotografii') with check (bucket_id = 'fotografii');
create policy foto_select on storage.objects for select to public
  using (bucket_id = 'fotografii');

-- 2) Verifică: trebuie să vezi bucket-ul „fotografii” (public = true) și cele 3 politici foto_*
select id, public from storage.buckets where id = 'fotografii';
select policyname, roles, cmd from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'foto_%';

-- 3) După ce tehnicianul reîncearcă pozele: aici trebuie să apară rânduri noi
select id, job_id, tip, url, created_at from public.job_photos order by created_at desc limit 5;
