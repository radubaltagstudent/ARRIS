-- =====================================================================
-- 03 — DATE DE TEST (generate din fișierul 04_P4_date_test.xlsx)
-- Rulează DUPĂ ce ai creat cele 3 conturi din Authentication → Users:
--   patron@polihack.test, tehnician1@polihack.test, tehnician2@polihack.test
-- Se poate rula de mai multe ori: șterge și recreează firma de test.
-- Datele sunt inventate. Datele calendaristice sunt calculate față de ZIUA
-- în care rulezi scriptul (programările de azi apar „azi”).
-- =====================================================================
do $$ begin
  if (select count(*) from auth.users
      where email in ('patron@polihack.test','tehnician1@polihack.test','tehnician2@polihack.test')) < 3 then
    raise exception 'Lipsesc conturile de test. Creează-le mai întâi în Authentication -> Users (vezi GHID_P2).';
  end if;
end $$;

delete from public.companies where id = '00000000-0000-0000-0000-000000000001';

insert into public.companies (id, nume, cui) values ('00000000-0000-0000-0000-000000000001', 'Termo Service SRL', 'RO00000000');

-- profiluri (legate de conturile din Authentication prin email)
insert into public.users (id, company_id, rol, nume, telefon, email)
select au.id, '00000000-0000-0000-0000-000000000001'::uuid, v.rol, v.nume, v.telefon, v.email
from (values
('patron@polihack.test','owner','Mihai Popescu','0700 000 001'),
('tehnician1@polihack.test','technician','Andrei Ionescu','0700 000 002'),
('tehnician2@polihack.test','technician','Radu Marin','0700 000 003')
) as v(email, rol, nume, telefon)
join auth.users au on au.email = v.email;

-- clienți
insert into public.clients (id, company_id, nume, telefon, adresa, lat, lng) values
('00000000-0000-0000-0000-000000000201','00000000-0000-0000-0000-000000000001','Familia Pop','0711 000 001','Str. Aurel Vlaicu nr. 12, Cluj-Napoca',46.779653,23.621153),
('00000000-0000-0000-0000-000000000202','00000000-0000-0000-0000-000000000001','Asociația de Proprietari Primăverii 8','0711 000 002','Str. Primăverii nr. 8, Cluj-Napoca',46.755739,23.555165),
('00000000-0000-0000-0000-000000000203','00000000-0000-0000-0000-000000000001','Cabinet Stomatologic DentaVita','0711 000 003','Str. Observatorului nr. 30, Cluj-Napoca',46.75628,23.592239),
('00000000-0000-0000-0000-000000000204','00000000-0000-0000-0000-000000000001','Restaurant La Ceaun Verde','0711 000 004','Str. Napoca nr. 5, Cluj-Napoca',46.768332,23.589066),
('00000000-0000-0000-0000-000000000205','00000000-0000-0000-0000-000000000001','Birou Expert Calcul SRL','0711 000 005','Str. Constantin Brâncuși nr. 100, Cluj-Napoca',46.762559,23.610879),
('00000000-0000-0000-0000-000000000206','00000000-0000-0000-0000-000000000001','Școala Gimnazială Lumina Cluj','0711 000 006','Str. Donath nr. 50, Cluj-Napoca',46.772626,23.555853),
('00000000-0000-0000-0000-000000000207','00000000-0000-0000-0000-000000000001','Ion Mureșan','0711 000 007','Str. Bună Ziua nr. 70, Cluj-Napoca',46.749583,23.60375),
('00000000-0000-0000-0000-000000000208','00000000-0000-0000-0000-000000000001','Atelier Lemn Fin SRL','0711 000 008','Str. Fabricii nr. 30, Cluj-Napoca',46.796557,23.612956);

-- lista de prețuri (fără TVA; TVA 21%% provizoriu, confirmat de P5 cu sursa ANAF)
insert into public.price_items (company_id, denumire, tip, unitate, pret, tva, sinonime) values
('00000000-0000-0000-0000-000000000001','Pompă de circulație 25-60','piesa','buc',650,21,'pompa de circulație, pompa de la centrală, pompa de recirculare'),
('00000000-0000-0000-0000-000000000001','Pompă de circulație 25-40','piesa','buc',540,21,'pompa mică de circulație, pompa 25-40'),
('00000000-0000-0000-0000-000000000001','Vas de expansiune 8 L','piesa','buc',180,21,'vas de expansiune de 8 litri, vasul mic, expansiune 8'),
('00000000-0000-0000-0000-000000000001','Vas de expansiune 18 L','piesa','buc',260,21,'vas de expansiune de 18 litri, vasul de 18, expansiune 18'),
('00000000-0000-0000-0000-000000000001','Vas de expansiune 24 L','piesa','buc',290,21,'vas de expansiune de 24 litri, vasul de 24, expansiune 24'),
('00000000-0000-0000-0000-000000000001','Supapă de siguranță 3 bar','piesa','buc',55,21,'supapa de siguranță, supapa de 3 bari, supapa de presiune'),
('00000000-0000-0000-0000-000000000001','Manometru 0-4 bar','piesa','buc',40,21,'manometru, ceas de presiune, indicator de presiune'),
('00000000-0000-0000-0000-000000000001','Termostat centrală','piesa','buc',150,21,'termostat, termostatul de la centrală, termostat de cameră'),
('00000000-0000-0000-0000-000000000001','Senzor temperatură','piesa','buc',95,21,'senzor, sonda de temperatură, senzorul NTC'),
('00000000-0000-0000-0000-000000000001','Electrovană','piesa','buc',210,21,'electrovana, electroventil, vană electrică'),
('00000000-0000-0000-0000-000000000001','Filtru de impurități 1/2','piesa','buc',48,21,'filtru Y, filtru de mizerie, sita'),
('00000000-0000-0000-0000-000000000001','Kit întreținere centrală','piesa','buc',120,21,'kit de revizie, set de garnituri centrală, kit întreținere'),
('00000000-0000-0000-0000-000000000001','Aerisitor automat 1/2','piesa','buc',25,21,'aerisitor, dezaerator, ventil de aerisire'),
('00000000-0000-0000-0000-000000000001','Schimbător de căldură secundar','piesa','buc',320,21,'schimbător în plăci, schimbătorul de apă caldă, schimbător'),
('00000000-0000-0000-0000-000000000001','Robinet de colț 1/2','piesa','buc',25,21,'robinet de colț, colțar, robinet colțar'),
('00000000-0000-0000-0000-000000000001','Robinet cu sferă 1/2','piesa','buc',35,21,'vană cu sferă, vana, robinet cu bilă'),
('00000000-0000-0000-0000-000000000001','Sifon chiuvetă','piesa','buc',45,21,'sifon, sifonul de la chiuvetă, scurgere chiuvetă'),
('00000000-0000-0000-0000-000000000001','Baterie chiuvetă','piesa','buc',220,21,'bateria de la chiuvetă, baterie bucătărie, robinet de chiuvetă'),
('00000000-0000-0000-0000-000000000001','Baterie duș','piesa','buc',280,21,'bateria de la duș, baterie cabină, robinet de duș'),
('00000000-0000-0000-0000-000000000001','Furtun flexibil apă 50 cm','piesa','buc',18,21,'furtun flexibil, racord flexibil, flexibil'),
('00000000-0000-0000-0000-000000000001','Mecanism rezervor WC','piesa','buc',75,21,'mecanism de WC, interiorul de la bazin, mecanism bazin'),
('00000000-0000-0000-0000-000000000001','Flotor rezervor WC','piesa','buc',35,21,'flotor, plutitor, robinet cu flotor'),
('00000000-0000-0000-0000-000000000001','Vas WC complet','piesa','buc',480,21,'WC, closet, vas de toaletă'),
('00000000-0000-0000-0000-000000000001','Set garnituri sanitare','piesa','buc',12,21,'garnituri, garnitură, set de oringuri'),
('00000000-0000-0000-0000-000000000001','Racord WC flexibil','piesa','buc',28,21,'burduf WC, racord la WC, manșetă WC'),
('00000000-0000-0000-0000-000000000001','Țeavă PPR 20 mm','piesa','m',9,21,'țeavă PPR de 20, țeavă verde de 20, PPR 20'),
('00000000-0000-0000-0000-000000000001','Țeavă PPR 25 mm','piesa','m',11,21,'țeavă PPR de 25, PPR 25, țeavă de 25'),
('00000000-0000-0000-0000-000000000001','Țeavă multistrat 16 mm','piesa','m',6,21,'multistrat de 16, pex de 16, țeavă multistrat mică'),
('00000000-0000-0000-0000-000000000001','Țeavă multistrat 20 mm','piesa','m',9,21,'multistrat de 20, pex de 20, țeavă multistrat'),
('00000000-0000-0000-0000-000000000001','Fitinguri PPR 20 mm','piesa','buc',6,21,'fiting PPR, fitinguri, piese PPR de 20'),
('00000000-0000-0000-0000-000000000001','Cot PPR 20 mm','piesa','buc',3,21,'cot de 20, colț PPR, cot PPR'),
('00000000-0000-0000-0000-000000000001','Cot PPR 25 mm','piesa','buc',4,21,'cot de 25, cot PPR mare, colț de 25'),
('00000000-0000-0000-0000-000000000001','Mufă PPR 20 mm','piesa','buc',2.5,21,'mufă de 20, mufă PPR, manșon'),
('00000000-0000-0000-0000-000000000001','Teu PPR 20 mm','piesa','buc',3.5,21,'teu de 20, teu PPR, ramificație'),
('00000000-0000-0000-0000-000000000001','Fiting multistrat 16 mm','piesa','buc',14,21,'fiting de presare, fiting multistrat, racord pex'),
('00000000-0000-0000-0000-000000000001','Anod de magneziu boiler','piesa','buc',70,21,'anod, anodul de magneziu, anodul de la boiler'),
('00000000-0000-0000-0000-000000000001','Rezistență boiler','piesa','buc',120,21,'rezistența, rezistența de la boiler, element de încălzire'),
('00000000-0000-0000-0000-000000000001','Termostat boiler','piesa','buc',65,21,'termostatul de la boiler, termostat de boiler, regulator boiler'),
('00000000-0000-0000-0000-000000000001','Garnitură flanșă boiler','piesa','buc',20,21,'garnitura de la boiler, garnitură flanșă, flanșă'),
('00000000-0000-0000-0000-000000000001','Supapă siguranță boiler 1/2','piesa','buc',38,21,'supapa de la boiler, supapă de sens boiler, supapa de 6 bari'),
('00000000-0000-0000-0000-000000000001','Manoperă instalator','manopera','ora',120,21,'manoperă, ore de lucru, per oră'),
('00000000-0000-0000-0000-000000000001','Manoperă urgență','manopera','ora',180,21,'urgență, manoperă de urgență, intervenție urgentă'),
('00000000-0000-0000-0000-000000000001','Revizie centrală termică','manopera','lucrare',250,21,'revizie la centrală, revizie, verificare centrală'),
('00000000-0000-0000-0000-000000000001','Spălare instalație încălzire','manopera','lucrare',300,21,'spălare instalație, spălat calorifere, curățare instalație'),
('00000000-0000-0000-0000-000000000001','Reparație pierdere țeavă','manopera','lucrare',150,21,'reparație țeavă, pierdea țeava, scurgere la țeavă'),
('00000000-0000-0000-0000-000000000001','Montaj centrală termică','manopera','lucrare',700,21,'montaj centrală, instalare centrală, pus centrală'),
('00000000-0000-0000-0000-000000000001','Montaj boiler','manopera','lucrare',250,21,'montaj boiler, instalare boiler, pus boiler'),
('00000000-0000-0000-0000-000000000001','Desfundare scurgere','manopera','lucrare',180,21,'desfundat, desfundare, scurgere înfundată'),
('00000000-0000-0000-0000-000000000001','Deplasare în oraș','deplasare','deplasare',50,21,'deplasare, drum, deplasare în oraș'),
('00000000-0000-0000-0000-000000000001','Deplasare în afara orașului','deplasare','deplasare',100,21,'deplasare în afara orașului, drum la țară, în afara orașului');

-- checklist-uri pe tip de lucrare
insert into public.checklist_templates (company_id, tip_lucrare, nr, pas) values
('00000000-0000-0000-0000-000000000001','revizie',1,'Verifică presiunea din instalație'),
('00000000-0000-0000-0000-000000000001','revizie',2,'Verifică vasul de expansiune'),
('00000000-0000-0000-0000-000000000001','revizie',3,'Curăță filtrul de impurități'),
('00000000-0000-0000-0000-000000000001','revizie',4,'Verifică supapa de siguranță'),
('00000000-0000-0000-0000-000000000001','revizie',5,'Testează pornirea și apa caldă'),
('00000000-0000-0000-0000-000000000001','revizie',6,'Fă poze la final'),
('00000000-0000-0000-0000-000000000001','reparatie',1,'Fă poze înainte'),
('00000000-0000-0000-0000-000000000001','reparatie',2,'Închide apa sau alimentarea'),
('00000000-0000-0000-0000-000000000001','reparatie',3,'Înlocuiește sau repară piesa'),
('00000000-0000-0000-0000-000000000001','reparatie',4,'Verifică să nu existe pierderi'),
('00000000-0000-0000-0000-000000000001','reparatie',5,'Testează funcționarea'),
('00000000-0000-0000-0000-000000000001','reparatie',6,'Fă poze după'),
('00000000-0000-0000-0000-000000000001','montaj',1,'Verifică piesele primite'),
('00000000-0000-0000-0000-000000000001','montaj',2,'Fă poze înainte'),
('00000000-0000-0000-0000-000000000001','montaj',3,'Montează echipamentul'),
('00000000-0000-0000-0000-000000000001','montaj',4,'Verifică etanșeitatea'),
('00000000-0000-0000-0000-000000000001','montaj',5,'Testează cu clientul'),
('00000000-0000-0000-0000-000000000001','montaj',6,'Fă poze după'),
('00000000-0000-0000-0000-000000000001','verificare',1,'Notează problema descrisă de client'),
('00000000-0000-0000-0000-000000000001','verificare',2,'Verifică presiunea'),
('00000000-0000-0000-0000-000000000001','verificare',3,'Caută pierderi vizibile'),
('00000000-0000-0000-0000-000000000001','verificare',4,'Notează constatările'),
('00000000-0000-0000-0000-000000000001','verificare',5,'Fă o poză');

-- lucrări
insert into public.jobs (id, company_id, client_id, technician_id, descriere, adresa, lat, lng, tip_lucrare, programat_la, necesita_factura, status, started_at, finished_at, arrival_lat, arrival_lng, arrival_dist_m, in_afara_zonei, observatii)
select v.id::uuid, c.company_id, c.id, u.id, v.descriere, c.adresa, c.lat, c.lng, v.tip, v.prog, v.nec, v.stare, v.st, v.fin, case when v.stare = 'programata' then null else c.lat end, case when v.stare = 'programata' then null else c.lng end, v.dist, v.afara, null
from (values
('00000000-0000-0000-0000-000000000301','Familia Pop','tehnician1@polihack.test','Înlocuire pompă de circulație','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '0 days') + time '16:30') at time zone 'Europe/Bucharest'),true::boolean,'programata',null::timestamptz,null::timestamptz,0,null::int::int,false::boolean),
('00000000-0000-0000-0000-000000000302','Școala Gimnazială Lumina Cluj','tehnician2@polihack.test','Verificare calorifere reci','verificare',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '0 days') + time '09:00') at time zone 'Europe/Bucharest'),true::boolean,'programata',null::timestamptz,null::timestamptz,0,null::int::int,false::boolean),
('00000000-0000-0000-0000-000000000303','Cabinet Stomatologic DentaVita','tehnician1@polihack.test','Pierdere la țeavă în baie','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '0 days') + time '13:30') at time zone 'Europe/Bucharest'),true::boolean,'in_lucru',least((((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '0 days') + time '13:30') at time zone 'Europe/Bucharest'), now() - interval '25 minutes'),null::timestamptz,0,35::int,false::boolean),
('00000000-0000-0000-0000-000000000304','Asociația de Proprietari Primăverii 8','tehnician2@polihack.test','Schimbat vas de expansiune','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '1 days') + time '10:00') at time zone 'Europe/Bucharest'),true::boolean,'semnata',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '1 days') + time '10:00') at time zone 'Europe/Bucharest'),((((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '1 days') + time '10:00') at time zone 'Europe/Bucharest') + interval '120 minutes'),0,42::int,false::boolean),
('00000000-0000-0000-0000-000000000305','Restaurant La Ceaun Verde','tehnician1@polihack.test','Înlocuit baterie și sifon','montaj',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '10 days') + time '11:00') at time zone 'Europe/Bucharest'),true::boolean,'facturata',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '10 days') + time '11:00') at time zone 'Europe/Bucharest'),((((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '10 days') + time '11:00') at time zone 'Europe/Bucharest') + interval '60 minutes'),0,42::int,false::boolean),
('00000000-0000-0000-0000-000000000306','Ion Mureșan','tehnician2@polihack.test','Schimbat rezistență și anod la boiler','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '18 days') + time '14:00') at time zone 'Europe/Bucharest'),true::boolean,'facturata',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '18 days') + time '14:00') at time zone 'Europe/Bucharest'),((((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '18 days') + time '14:00') at time zone 'Europe/Bucharest') + interval '90 minutes'),0,310::int,true::boolean),
('00000000-0000-0000-0000-000000000307','Birou Expert Calcul SRL','tehnician1@polihack.test','Revizie centrală','revizie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '30 days') + time '09:30') at time zone 'Europe/Bucharest'),true::boolean,'incasata',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '30 days') + time '09:30') at time zone 'Europe/Bucharest'),((((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '30 days') + time '09:30') at time zone 'Europe/Bucharest') + interval '90 minutes'),0,42::int,false::boolean),
('00000000-0000-0000-0000-000000000308','Atelier Lemn Fin SRL','tehnician2@polihack.test','Verificare presiune centrală, fără factură','verificare',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '2 days') + time '12:00') at time zone 'Europe/Bucharest'),false::boolean,'semnata',(((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '2 days') + time '12:00') at time zone 'Europe/Bucharest'),((((date_trunc('day', now() at time zone 'Europe/Bucharest') - interval '2 days') + time '12:00') at time zone 'Europe/Bucharest') + interval '30 minutes'),0,42::int,false::boolean)
) as v(id, client, tech, descriere, tip, prog, nec, stare, st, fin, nul, dist, afara)
join public.clients c on c.nume = v.client and c.company_id = '00000000-0000-0000-0000-000000000001'
join public.users u on u.email = v.tech;

-- checklist inițial pe fiecare lucrare (bifat complet la lucrările terminate)
update public.jobs j set checklist = coalesce((
  select jsonb_agg(jsonb_build_object('nr', t.nr, 'pas', t.pas,
         'facut', case when j.status in ('semnata','facturata','incasata','finalizata') then true
                       when j.status = 'in_lucru' and t.nr <= 1 then true else false end)
         order by t.nr)
  from public.checklist_templates t
  where t.company_id = j.company_id and t.tip_lucrare = j.tip_lucrare), '[]'::jsonb)
where j.company_id = '00000000-0000-0000-0000-000000000001';

-- linii de deviz
insert into public.job_lines (job_id, price_item_id, denumire, cantitate, pret, tva, sursa)
select v.job::uuid, p.id, p.denumire, v.qty::numeric, p.pret, p.tva, 'dictare'
from (values
('00000000-0000-0000-0000-000000000304','Vas de expansiune 18 L','1'),
('00000000-0000-0000-0000-000000000304','Manoperă instalator','2'),
('00000000-0000-0000-0000-000000000304','Deplasare în oraș','1'),
('00000000-0000-0000-0000-000000000305','Baterie chiuvetă','1'),
('00000000-0000-0000-0000-000000000305','Sifon chiuvetă','1'),
('00000000-0000-0000-0000-000000000305','Manoperă instalator','1'),
('00000000-0000-0000-0000-000000000306','Rezistență boiler','1'),
('00000000-0000-0000-0000-000000000306','Anod de magneziu boiler','1'),
('00000000-0000-0000-0000-000000000306','Manoperă instalator','1.5'),
('00000000-0000-0000-0000-000000000307','Revizie centrală termică','1'),
('00000000-0000-0000-0000-000000000307','Deplasare în oraș','1')
) as v(job, nume, qty)
join public.price_items p on p.denumire = v.nume and p.company_id = '00000000-0000-0000-0000-000000000001';

-- semnături (SVG de exemplu) la lucrările semnate/facturate/încasate
insert into public.signatures (job_id, svg, semnat_la)
select j.id,
 '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160"><path d="M20 110 C60 20 90 150 130 80 S200 40 230 100 S290 70 300 90" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/></svg>',
 j.finished_at
from public.jobs j where j.company_id = '00000000-0000-0000-0000-000000000001' and j.status in ('semnata','facturata','incasata','finalizata');

-- devize emise (facturate / încasate)
insert into public.invoices (company_id, job_id, numar, total, status, created_at)
select j.company_id, j.id, 'GD-' || lpad((row_number() over (order by j.finished_at))::text, 6, '0'),
  round(coalesce((select sum(l.cantitate * l.pret * (1 + l.tva / 100)) from public.job_lines l where l.job_id = j.id), 0), 2),
  case when j.status = 'incasata' then 'incasata' else 'emisa' end,
  j.finished_at + interval '3 hours'
from public.jobs j where j.company_id = '00000000-0000-0000-0000-000000000001' and j.status in ('facturata','incasata');

-- o poziție de pornire pentru tehnicianul aflat „în lucru”, ca harta să nu fie goală
insert into public.locations (id, technician_id, job_id, lat, lng, accuracy, created_at)
select gen_random_uuid(), j.technician_id, j.id, j.lat + 0.0004, j.lng + 0.0003, 10, now() - interval '1 minute'
from public.jobs j where j.company_id = '00000000-0000-0000-0000-000000000001' and j.status = 'in_lucru';

-- verificare finală: ar trebui să vezi 3 utilizatori, 8 clienți, 50 articole, 8 lucrări
select (select count(*) from public.users) as utilizatori, (select count(*) from public.clients) as clienti, (select count(*) from public.price_items) as articole, (select count(*) from public.jobs) as lucrari;
