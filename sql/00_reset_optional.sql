-- =====================================================================
-- 00 — RESETARE (OPȚIONAL, DOAR DACĂ REFOLOSIȚI UN PROIECT CU DATE VECHI)
-- Rulează acest fișier DOAR dacă proiectul Supabase conține tabelele
-- din planul inițial și P2 a hotărât să le șteargă.
-- Într-un proiect nou și gol, NU rula acest fișier.
-- ATENȚIE: șterge definitiv tabelele de mai jos și datele din ele.
-- =====================================================================
drop table if exists public.invoices cascade;
drop table if exists public.locations cascade;
drop table if exists public.signatures cascade;
drop table if exists public.job_lines cascade;
drop table if exists public.job_photos cascade;
drop table if exists public.jobs cascade;
drop table if exists public.checklist_templates cascade;
drop table if exists public.price_items cascade;
drop table if exists public.clients cascade;
drop table if exists public.users cascade;
drop table if exists public.companies cascade;
drop function if exists public.raport_public(uuid);
drop function if exists public.plata_demo(uuid);
drop function if exists public.job_visible(uuid);
drop function if exists public.job_editable(uuid);
drop function if exists public.my_company();
drop function if exists public.my_role();
drop function if exists public.jobs_guard();
