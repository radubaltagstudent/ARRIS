-- =====================================================================
-- 02 — REGULI DE ACCES (RLS) ȘI STOCARE
-- Rulează după 01. Fiecare utilizator vede doar datele firmei lui;
-- tehnicianul vede doar lucrările lui.
-- =====================================================================
alter table public.companies enable row level security;
alter table public.users enable row level security;
alter table public.clients enable row level security;
alter table public.price_items enable row level security;
alter table public.checklist_templates enable row level security;
alter table public.jobs enable row level security;
alter table public.job_photos enable row level security;
alter table public.job_lines enable row level security;
alter table public.signatures enable row level security;
alter table public.locations enable row level security;
alter table public.invoices enable row level security;

-- citire în cadrul firmei
create policy companies_sel on public.companies for select to authenticated
  using (id = public.my_company());
create policy users_sel on public.users for select to authenticated
  using (company_id = public.my_company());

-- clienți, prețuri, checklist-uri: citesc toți din firmă, scrie doar patronul
create policy clients_sel on public.clients for select to authenticated
  using (company_id = public.my_company());
create policy clients_wr on public.clients for all to authenticated
  using (company_id = public.my_company() and public.my_role() = 'owner')
  with check (company_id = public.my_company() and public.my_role() = 'owner');

create policy prices_sel on public.price_items for select to authenticated
  using (company_id = public.my_company());
create policy prices_wr on public.price_items for all to authenticated
  using (company_id = public.my_company() and public.my_role() = 'owner')
  with check (company_id = public.my_company() and public.my_role() = 'owner');

create policy tpl_sel on public.checklist_templates for select to authenticated
  using (company_id = public.my_company());
create policy tpl_wr on public.checklist_templates for all to authenticated
  using (company_id = public.my_company() and public.my_role() = 'owner')
  with check (company_id = public.my_company() and public.my_role() = 'owner');

-- lucrări
create policy jobs_sel on public.jobs for select to authenticated
  using (company_id = public.my_company()
         and (public.my_role() = 'owner' or technician_id = auth.uid()));
create policy jobs_ins on public.jobs for insert to authenticated
  with check (company_id = public.my_company() and public.my_role() = 'owner');
create policy jobs_upd on public.jobs for update to authenticated
  using (company_id = public.my_company()
         and (public.my_role() = 'owner'
              or (technician_id = auth.uid() and status in ('programata','in_lucru','semnata'))))
  with check (company_id = public.my_company());
create policy jobs_del on public.jobs for delete to authenticated
  using (company_id = public.my_company() and public.my_role() = 'owner');

-- linii, poze, semnături: urmează lucrarea
create policy lines_sel on public.job_lines for select to authenticated using (public.job_visible(job_id));
create policy lines_wr on public.job_lines for all to authenticated
  using (public.job_editable(job_id)) with check (public.job_editable(job_id));

create policy photos_sel on public.job_photos for select to authenticated using (public.job_visible(job_id));
create policy photos_wr on public.job_photos for all to authenticated
  using (public.job_editable(job_id)) with check (public.job_editable(job_id));

create policy sig_sel on public.signatures for select to authenticated using (public.job_visible(job_id));
create policy sig_wr on public.signatures for all to authenticated
  using (public.job_editable(job_id)) with check (public.job_editable(job_id));

-- locații: tehnicianul inserează doar ale lui; patronul citește pe toate din firmă
create policy loc_ins on public.locations for insert to authenticated
  with check (technician_id = auth.uid());
create policy loc_sel on public.locations for select to authenticated
  using (company_id = public.my_company()
         and (public.my_role() = 'owner' or technician_id = auth.uid()));

-- facturi (devize emise): doar patronul
create policy inv_all on public.invoices for all to authenticated
  using (company_id = public.my_company() and public.my_role() = 'owner')
  with check (company_id = public.my_company() and public.my_role() = 'owner');

-- timp real: harta patronului primește locațiile și schimbările de stare
do $$ begin
  alter publication supabase_realtime add table public.locations;
exception when others then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.jobs;
exception when others then null; end $$;

-- stocare poze: bucket PUBLIC pentru demo (în producție: bucket privat + linkuri semnate)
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
