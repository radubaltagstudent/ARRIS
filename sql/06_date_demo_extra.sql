-- =====================================================================
-- 06 — DATE DEMO SUPLIMENTARE (proiecte mai reale pentru demo)
-- Rulează DUPĂ 03_seed.sql (firma „Termo Service SRL” și cele 3 conturi trebuie să existe).
-- Adaugă 18 clienți și 32 lucrări în toate stările: programate (azi, mâine, poimâine),
-- una întârziată, două în lucru (cu tehnicieni pe hartă), semnate în așteptarea aprobării,
-- facturate neîncasate (cu vechime diferită), încasate în ultimele 8 săptămâni și închise fără factură.
-- Se poate rula de mai multe ori: șterge doar datele proprii (id-uri 000...05xx / 000...06xx).
-- Datele sunt inventate. Datele calendaristice se calculează față de ziua rulării.
-- Fotografiile nu sunt incluse (se adaugă din aplicație la demo).
-- =====================================================================
do $$ begin
  if not exists (select 1 from public.companies where id = '00000000-0000-0000-0000-000000000001') then
    raise exception 'Rulează mai întâi 03_seed.sql (firma de test lipsește).';
  end if;
end $$;

-- curățare (doar datele acestui script)
delete from public.locations where job_id in (select id from public.jobs where id::text like '00000000-0000-0000-0000-0000000006__');
delete from public.jobs where id::text like '00000000-0000-0000-0000-0000000006__';
delete from public.clients where id::text like '00000000-0000-0000-0000-0000000005__';

-- clienți
insert into public.clients (id, company_id, nume, telefon, adresa, lat, lng) values
('00000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000001','Familia Rus','0722 410 101','Str. Mehedinți nr. 14, Cluj-Napoca',46.7702,23.6112),
('00000000-0000-0000-0000-000000000502','00000000-0000-0000-0000-000000000001','Maria Todoran','0722 410 102','Calea Mănăștur nr. 40, Cluj-Napoca',46.7528,23.5561),
('00000000-0000-0000-0000-000000000503','00000000-0000-0000-0000-000000000001','Pensiunea Vila Ardeleana SRL','0722 410 103','Str. Făget nr. 7, Cluj-Napoca',46.7391,23.571),
('00000000-0000-0000-0000-000000000504','00000000-0000-0000-0000-000000000001','Clinica Medicală Sanavita','0722 410 104','Str. Moților nr. 22, Cluj-Napoca',46.7655,23.5802),
('00000000-0000-0000-0000-000000000505','00000000-0000-0000-0000-000000000001','Cofetăria Dulce Napoca','0722 410 105','Str. Memorandumului nr. 9, Cluj-Napoca',46.7691,23.5895),
('00000000-0000-0000-0000-000000000506','00000000-0000-0000-0000-000000000001','Familia Câmpean','0722 410 106','Str. Albac nr. 3, Cluj-Napoca',46.7805,23.6048),
('00000000-0000-0000-0000-000000000507','00000000-0000-0000-0000-000000000001','Asociația Bloc Zorilor 21','0722 410 107','Str. Observatorului nr. 21, Cluj-Napoca',46.7549,23.5871),
('00000000-0000-0000-0000-000000000508','00000000-0000-0000-0000-000000000001','Hotel Rex Garden','0722 410 108','Str. Dorobanților nr. 18, Cluj-Napoca',46.7742,23.5968),
('00000000-0000-0000-0000-000000000509','00000000-0000-0000-0000-000000000001','Gabriel Sabo','0722 410 109','Str. Teodor Mihali nr. 31, Cluj-Napoca',46.7604,23.6039),
('00000000-0000-0000-0000-000000000510','00000000-0000-0000-0000-000000000001','Salon Frumusețea Ta SRL','0722 410 110','Str. Păcii nr. 11, Cluj-Napoca',46.7718,23.6205),
('00000000-0000-0000-0000-000000000511','00000000-0000-0000-0000-000000000001','Liceul Tehnologic Meridian','0722 410 111','Str. Pasteur nr. 12, Cluj-Napoca',46.7587,23.5779),
('00000000-0000-0000-0000-000000000512','00000000-0000-0000-0000-000000000001','Dr. Ioana Câmpeanu','0722 410 112','Str. Cernavodă nr. 5, Cluj-Napoca',46.7789,23.5733),
('00000000-0000-0000-0000-000000000513','00000000-0000-0000-0000-000000000001','Alimentara La Colț','0722 410 113','Str. Titulescu nr. 28, Cluj-Napoca',46.7771,23.6091),
('00000000-0000-0000-0000-000000000514','00000000-0000-0000-0000-000000000001','Familia Bota','0722 410 114','Str. Fabricii de Chibrituri nr. 8, Cluj-Napoca',46.7943,23.6177),
('00000000-0000-0000-0000-000000000515','00000000-0000-0000-0000-000000000001','Atelier Auto Rapid SRL','0722 410 115','Str. Clujului nr. 120, Cluj-Napoca',46.7981,23.6249),
('00000000-0000-0000-0000-000000000516','00000000-0000-0000-0000-000000000001','Creșa Căsuța Veselă','0722 410 116','Str. Bisericii Ortodoxe nr. 16, Cluj-Napoca',46.7633,23.5462),
('00000000-0000-0000-0000-000000000517','00000000-0000-0000-0000-000000000001','Teodora Man','0722 410 117','Str. Gării nr. 19, Cluj-Napoca',46.7849,23.5991),
('00000000-0000-0000-0000-000000000518','00000000-0000-0000-0000-000000000001','Restaurant Pe Terasă','0722 410 118','Str. Iuliu Maniu nr. 6, Cluj-Napoca',46.7677,23.5912);

-- lucrări
insert into public.jobs (id, company_id, client_id, technician_id, descriere, adresa, lat, lng, tip_lucrare, programat_la, necesita_factura, status, started_at, finished_at, arrival_lat, arrival_lng, arrival_dist_m, in_afara_zonei, dictare_text)
select v.id::uuid, c.company_id, c.id, u.id, v.descriere, c.adresa, c.lat, c.lng, v.tip, v.prog, v.nec, v.stare, v.st, v.fin,
  case when v.stare = 'programata' then null else c.lat + v.dist / 111000.0 end,
  case when v.stare = 'programata' then null else c.lng end,
  v.dist, v.afara, v.dictare
from (values
('00000000-0000-0000-0000-000000000601','Familia Rus','tehnician1@polihack.test','Înlocuire pompă de circulație care face zgomot','reparatie',now() + interval '90 minutes',true,'programata',null::timestamptz,null::timestamptz,null::int,false,null::text),
('00000000-0000-0000-0000-000000000602','Cofetăria Dulce Napoca','tehnician2@polihack.test','Revizie anuală centrală termică, cofetărie','revizie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (1) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest')),true,'programata',null::timestamptz,null::timestamptz,null::int,false,null::text),
('00000000-0000-0000-0000-000000000603','Hotel Rex Garden','tehnician1@polihack.test','Montaj boiler 80 L în camera tehnică','montaj',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (1) * interval '1 day' + time '11:30') at time zone 'Europe/Bucharest')),true,'programata',null::timestamptz,null::timestamptz,null::int,false,null::text),
('00000000-0000-0000-0000-000000000604','Dr. Ioana Câmpeanu','tehnician2@polihack.test','Verificare presiune scăzută în instalație','verificare',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (1) * interval '1 day' + time '14:00') at time zone 'Europe/Bucharest')),true,'programata',null::timestamptz,null::timestamptz,null::int,false,null::text),
('00000000-0000-0000-0000-000000000605','Creșa Căsuța Veselă','tehnician1@polihack.test','Revizie centrală și spălare instalație, creșă','revizie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (2) * interval '1 day' + time '10:00') at time zone 'Europe/Bucharest')),true,'programata',null::timestamptz,null::timestamptz,null::int,false,null::text),
('00000000-0000-0000-0000-000000000606','Gabriel Sabo','tehnician2@polihack.test','Schimbare baterie duș și robineți de colț','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (2) * interval '1 day' + time '13:00') at time zone 'Europe/Bucharest')),true,'programata',null::timestamptz,null::timestamptz,null::int,false,null::text),
('00000000-0000-0000-0000-000000000607','Alimentara La Colț','tehnician1@polihack.test','Desfundare scurgere în spălătorul magazinului','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (3) * interval '1 day' + time '09:30') at time zone 'Europe/Bucharest')),true,'programata',null::timestamptz,null::timestamptz,null::int,false,null::text),
('00000000-0000-0000-0000-000000000608','Pensiunea Vila Ardeleana SRL','tehnician2@polihack.test','Pierdere de apă la țeava din subsol','reparatie',now() - interval '40 minutes',true,'programata',null::timestamptz,null::timestamptz,null::int,false,null::text),
('00000000-0000-0000-0000-000000000609','Clinica Medicală Sanavita','tehnician1@polihack.test','Înlocuire electrovană la centrală, clinică','reparatie',now() - interval '55 minutes',true,'in_lucru',(now() - interval '55 minutes') + interval '5 minutes',null::timestamptz,34,false,null::text),
('00000000-0000-0000-0000-000000000610','Salon Frumusețea Ta SRL','tehnician2@polihack.test','Schimbare termostat și verificare centrală','reparatie',now() - interval '32 minutes',true,'in_lucru',(now() - interval '32 minutes') + interval '5 minutes',null::timestamptz,172,true,null::text),
('00000000-0000-0000-0000-000000000611','Familia Câmpean','tehnician2@polihack.test','Schimbare vas de expansiune','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (0) * interval '1 day' + time '08:30') at time zone 'Europe/Bucharest')),true,'semnata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (0) * interval '1 day' + time '08:30') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (0) * interval '1 day' + time '08:30') at time zone 'Europe/Bucharest'))) + interval '140 minutes',18,false,'am schimbat vasul de expansiune de 18 litri și am lucrat două ore'),
('00000000-0000-0000-0000-000000000612','Liceul Tehnologic Meridian','tehnician1@polihack.test','Revizie centrală termică, liceu','revizie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-1) * interval '1 day' + time '12:00') at time zone 'Europe/Bucharest')),true,'semnata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-1) * interval '1 day' + time '12:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-1) * interval '1 day' + time '12:00') at time zone 'Europe/Bucharest'))) + interval '105 minutes',41,false,'revizie la centrală, kit de întreținere, am schimbat filtrul de impurități'),
('00000000-0000-0000-0000-000000000613','Teodora Man','tehnician2@polihack.test','Schimbare mecanism WC','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-1) * interval '1 day' + time '16:00') at time zone 'Europe/Bucharest')),true,'semnata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-1) * interval '1 day' + time '16:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-1) * interval '1 day' + time '16:00') at time zone 'Europe/Bucharest'))) + interval '70 minutes',12,false,'am schimbat mecanismul de la bazinul de WC și flotorul, o oră de lucru'),
('00000000-0000-0000-0000-000000000614','Atelier Auto Rapid SRL','tehnician1@polihack.test','Verificare centrală, fără factură (contract de mentenanță)','verificare',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-1) * interval '1 day' + time '10:00') at time zone 'Europe/Bucharest')),false,'semnata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-1) * interval '1 day' + time '10:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-1) * interval '1 day' + time '10:00') at time zone 'Europe/Bucharest'))) + interval '50 minutes',22,false,'verificare de rutină, presiunea e bună, fără intervenții'),
('00000000-0000-0000-0000-000000000615','Maria Todoran','tehnician1@polihack.test','Schimbare pompă de circulație','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-3) * interval '1 day' + time '10:30') at time zone 'Europe/Bucharest')),true,'facturata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-3) * interval '1 day' + time '10:30') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-3) * interval '1 day' + time '10:30') at time zone 'Europe/Bucharest'))) + interval '115 minutes',27,false,'am schimbat pompa de circulație 25-60 și am lucrat o oră jumate'),
('00000000-0000-0000-0000-000000000616','Restaurant Pe Terasă','tehnician2@polihack.test','Spălare instalație de încălzire','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-6) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest')),true,'facturata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-6) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-6) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest'))) + interval '190 minutes',15,false,'spălare instalație încălzire, toate caloriferele'),
('00000000-0000-0000-0000-000000000617','Asociația Bloc Zorilor 21','tehnician1@polihack.test','Schimbare vas de expansiune 24 L','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-9) * interval '1 day' + time '14:00') at time zone 'Europe/Bucharest')),true,'facturata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-9) * interval '1 day' + time '14:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-9) * interval '1 day' + time '14:00') at time zone 'Europe/Bucharest'))) + interval '150 minutes',60,false,'am schimbat vasul de expansiune de 24 de litri'),
('00000000-0000-0000-0000-000000000618','Familia Bota','tehnician2@polihack.test','Montaj boiler electric','montaj',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-13) * interval '1 day' + time '11:00') at time zone 'Europe/Bucharest')),true,'facturata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-13) * interval '1 day' + time '11:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-13) * interval '1 day' + time '11:00') at time zone 'Europe/Bucharest'))) + interval '160 minutes',33,false,'montaj boiler, supapă de siguranță nouă'),
('00000000-0000-0000-0000-000000000619','Pensiunea Vila Ardeleana SRL','tehnician1@polihack.test','Montaj centrală termică nouă','montaj',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-17) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest')),true,'facturata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-17) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-17) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest'))) + interval '340 minutes',45,false,'montaj centrală termică, supapă de siguranță și manometru'),
('00000000-0000-0000-0000-000000000620','Familia Rus','tehnician2@polihack.test','Revizie centrală termică','revizie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-5) * interval '1 day' + time '15:00') at time zone 'Europe/Bucharest')),true,'incasata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-5) * interval '1 day' + time '15:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-5) * interval '1 day' + time '15:00') at time zone 'Europe/Bucharest'))) + interval '80 minutes',20,false,'revizie la centrală'),
('00000000-0000-0000-0000-000000000621','Clinica Medicală Sanavita','tehnician1@polihack.test','Schimbare rezistență și anod boiler','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-8) * interval '1 day' + time '10:00') at time zone 'Europe/Bucharest')),true,'incasata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-8) * interval '1 day' + time '10:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-8) * interval '1 day' + time '10:00') at time zone 'Europe/Bucharest'))) + interval '110 minutes',14,false,'am schimbat rezistența și anodul la boiler, o oră jumate'),
('00000000-0000-0000-0000-000000000622','Cofetăria Dulce Napoca','tehnician2@polihack.test','Înlocuire baterie și sifon chiuvetă','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-12) * interval '1 day' + time '13:30') at time zone 'Europe/Bucharest')),true,'incasata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-12) * interval '1 day' + time '13:30') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-12) * interval '1 day' + time '13:30') at time zone 'Europe/Bucharest'))) + interval '75 minutes',30,false,'baterie chiuvetă nouă și sifon'),
('00000000-0000-0000-0000-000000000623','Hotel Rex Garden','tehnician1@polihack.test','Revizie cu schimb de kit întreținere','revizie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-16) * interval '1 day' + time '09:30') at time zone 'Europe/Bucharest')),true,'incasata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-16) * interval '1 day' + time '09:30') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-16) * interval '1 day' + time '09:30') at time zone 'Europe/Bucharest'))) + interval '105 minutes',38,false,'revizie, kit de întreținere, filtru curățat'),
('00000000-0000-0000-0000-000000000624','Salon Frumusețea Ta SRL','tehnician2@polihack.test','Reparație pierdere la țeavă','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-21) * interval '1 day' + time '12:00') at time zone 'Europe/Bucharest')),true,'incasata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-21) * interval '1 day' + time '12:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-21) * interval '1 day' + time '12:00') at time zone 'Europe/Bucharest'))) + interval '120 minutes',19,false,'pierdere la țeavă, am refăcut racordul cu țeavă PPR'),
('00000000-0000-0000-0000-000000000625','Alimentara La Colț','tehnician1@polihack.test','Schimbare pompă de circulație 25-40','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-27) * interval '1 day' + time '16:00') at time zone 'Europe/Bucharest')),true,'incasata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-27) * interval '1 day' + time '16:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-27) * interval '1 day' + time '16:00') at time zone 'Europe/Bucharest'))) + interval '100 minutes',26,false,'pompa mică de circulație'),
('00000000-0000-0000-0000-000000000626','Creșa Căsuța Veselă','tehnician2@polihack.test','Desfundare scurgere','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-33) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest')),true,'incasata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-33) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-33) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest'))) + interval '60 minutes',11,false,'desfundat scurgerea de la chiuvetă'),
('00000000-0000-0000-0000-000000000627','Teodora Man','tehnician1@polihack.test','Schimbare baterie duș și robineți de colț','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-40) * interval '1 day' + time '14:30') at time zone 'Europe/Bucharest')),true,'incasata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-40) * interval '1 day' + time '14:30') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-40) * interval '1 day' + time '14:30') at time zone 'Europe/Bucharest'))) + interval '115 minutes',24,false,'baterie duș nouă, doi robineți de colț, furtunuri'),
('00000000-0000-0000-0000-000000000628','Maria Todoran','tehnician2@polihack.test','Urgență: electrovană defectă','reparatie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-47) * interval '1 day' + time '20:15') at time zone 'Europe/Bucharest')),true,'incasata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-47) * interval '1 day' + time '20:15') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-47) * interval '1 day' + time '20:15') at time zone 'Europe/Bucharest'))) + interval '130 minutes',36,false,'urgență, electrovana nu mai comută, am schimbat-o'),
('00000000-0000-0000-0000-000000000629','Liceul Tehnologic Meridian','tehnician1@polihack.test','Revizie centrală termică, liceu','revizie',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-54) * interval '1 day' + time '11:00') at time zone 'Europe/Bucharest')),true,'incasata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-54) * interval '1 day' + time '11:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-54) * interval '1 day' + time '11:00') at time zone 'Europe/Bucharest'))) + interval '80 minutes',17,false,'revizie la centrală'),
('00000000-0000-0000-0000-000000000630','Atelier Auto Rapid SRL','tehnician2@polihack.test','Verificare de rutină, contract de mentenanță','verificare',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-4) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest')),false,'finalizata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-4) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-4) * interval '1 day' + time '09:00') at time zone 'Europe/Bucharest'))) + interval '45 minutes',16,false,'verificare de rutină, totul în regulă'),
('00000000-0000-0000-0000-000000000631','Familia Câmpean','tehnician1@polihack.test','Verificare presiune instalație','verificare',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-11) * interval '1 day' + time '15:30') at time zone 'Europe/Bucharest')),false,'finalizata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-11) * interval '1 day' + time '15:30') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-11) * interval '1 day' + time '15:30') at time zone 'Europe/Bucharest'))) + interval '40 minutes',28,false,'am verificat presiunea, e în limite'),
('00000000-0000-0000-0000-000000000632','Restaurant Pe Terasă','tehnician2@polihack.test','Verificare calorifere reci','verificare',(((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-26) * interval '1 day' + time '10:30') at time zone 'Europe/Bucharest')),false,'finalizata',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-26) * interval '1 day' + time '10:30') at time zone 'Europe/Bucharest'))) + interval '10 minutes',((((date_trunc('day', now() at time zone 'Europe/Bucharest') + (-26) * interval '1 day' + time '10:30') at time zone 'Europe/Bucharest'))) + interval '55 minutes',21,false,'caloriferele de sus erau reci, am dat aer, merg bine')

) as v(id, client, tech, descriere, tip, prog, nec, stare, st, fin, dist, afara, dictare)
join public.clients c on c.nume = v.client and c.company_id = '00000000-0000-0000-0000-000000000001' and c.id::text like '00000000-0000-0000-0000-0000000005__'
join public.users u on u.email = v.tech;

update public.jobs set observatii = 'Inclusă în contractul de mentenanță anual.' where id = '00000000-0000-0000-0000-000000000614';
update public.jobs set observatii = 'Intervenție în afara programului.' where id = '00000000-0000-0000-0000-000000000628';
update public.jobs set observatii = 'Contract de mentenanță.' where id = '00000000-0000-0000-0000-000000000630';

-- checklist pe fiecare lucrare (bifat complet la cele terminate, primul pas la cele în lucru)
update public.jobs j set checklist = coalesce((
  select jsonb_agg(jsonb_build_object('nr', t.nr, 'pas', t.pas,
         'facut', case when j.status in ('semnata','facturata','incasata','finalizata') then true
                       when j.status = 'in_lucru' and t.nr <= 2 then true else false end)
         order by t.nr)
  from public.checklist_templates t
  where t.company_id = j.company_id and t.tip_lucrare = j.tip_lucrare), '[]'::jsonb)
where j.id::text like '00000000-0000-0000-0000-0000000006__';

-- linii de deviz (prețurile vin din lista firmei)
insert into public.job_lines (job_id, price_item_id, denumire, cantitate, pret, tva, sursa, incert)
select v.job::uuid, p.id, p.denumire, v.qty::numeric, p.pret, p.tva, 'dictare', v.incert
from (values
('00000000-0000-0000-0000-000000000611','Vas de expansiune 18 L',1,false),
('00000000-0000-0000-0000-000000000611','Manoperă instalator',2,false),
('00000000-0000-0000-0000-000000000611','Deplasare în oraș',1,false),
('00000000-0000-0000-0000-000000000612','Revizie centrală termică',1,false),
('00000000-0000-0000-0000-000000000612','Kit întreținere centrală',1,false),
('00000000-0000-0000-0000-000000000612','Filtru de impurități 1/2',1,false),
('00000000-0000-0000-0000-000000000612','Deplasare în oraș',1,false),
('00000000-0000-0000-0000-000000000613','Mecanism rezervor WC',1,false),
('00000000-0000-0000-0000-000000000613','Flotor rezervor WC',1,true),
('00000000-0000-0000-0000-000000000613','Manoperă instalator',1,false),
('00000000-0000-0000-0000-000000000615','Pompă de circulație 25-60',1,false),
('00000000-0000-0000-0000-000000000615','Manoperă instalator',1.5,false),
('00000000-0000-0000-0000-000000000615','Deplasare în oraș',1,false),
('00000000-0000-0000-0000-000000000616','Spălare instalație încălzire',1,false),
('00000000-0000-0000-0000-000000000616','Deplasare în oraș',1,false),
('00000000-0000-0000-0000-000000000617','Vas de expansiune 24 L',1,false),
('00000000-0000-0000-0000-000000000617','Manoperă instalator',2,false),
('00000000-0000-0000-0000-000000000617','Deplasare în oraș',1,false),
('00000000-0000-0000-0000-000000000618','Montaj boiler',1,false),
('00000000-0000-0000-0000-000000000618','Supapă siguranță boiler 1/2',1,false),
('00000000-0000-0000-0000-000000000618','Deplasare în oraș',1,false),
('00000000-0000-0000-0000-000000000619','Montaj centrală termică',1,false),
('00000000-0000-0000-0000-000000000619','Supapă de siguranță 3 bar',1,false),
('00000000-0000-0000-0000-000000000619','Manometru 0-4 bar',1,false),
('00000000-0000-0000-0000-000000000619','Deplasare în oraș',1,false),
('00000000-0000-0000-0000-000000000620','Revizie centrală termică',1,false),
('00000000-0000-0000-0000-000000000620','Deplasare în oraș',1,false),
('00000000-0000-0000-0000-000000000621','Rezistență boiler',1,false),
('00000000-0000-0000-0000-000000000621','Anod de magneziu boiler',1,false),
('00000000-0000-0000-0000-000000000621','Manoperă instalator',1.5,false),
('00000000-0000-0000-0000-000000000622','Baterie chiuvetă',1,false),
('00000000-0000-0000-0000-000000000622','Sifon chiuvetă',1,false),
('00000000-0000-0000-0000-000000000622','Manoperă instalator',1,false),
('00000000-0000-0000-0000-000000000623','Revizie centrală termică',1,false),
('00000000-0000-0000-0000-000000000623','Kit întreținere centrală',1,false),
('00000000-0000-0000-0000-000000000623','Filtru de impurități 1/2',1,false),
('00000000-0000-0000-0000-000000000623','Deplasare în oraș',1,false),
('00000000-0000-0000-0000-000000000624','Reparație pierdere țeavă',1,false),
('00000000-0000-0000-0000-000000000624','Țeavă PPR 20 mm',3,false),
('00000000-0000-0000-0000-000000000624','Cot PPR 20 mm',2,false),
('00000000-0000-0000-0000-000000000624','Manoperă instalator',1,false),
('00000000-0000-0000-0000-000000000625','Pompă de circulație 25-40',1,false),
('00000000-0000-0000-0000-000000000625','Manoperă instalator',1,false),
('00000000-0000-0000-0000-000000000625','Deplasare în oraș',1,false),
('00000000-0000-0000-0000-000000000626','Desfundare scurgere',1,false),
('00000000-0000-0000-0000-000000000626','Deplasare în oraș',1,false),
('00000000-0000-0000-0000-000000000627','Baterie duș',1,false),
('00000000-0000-0000-0000-000000000627','Robinet de colț 1/2',2,false),
('00000000-0000-0000-0000-000000000627','Furtun flexibil apă 50 cm',2,false),
('00000000-0000-0000-0000-000000000627','Manoperă instalator',1.5,false),
('00000000-0000-0000-0000-000000000628','Electrovană',1,false),
('00000000-0000-0000-0000-000000000628','Manoperă urgență',1.5,false),
('00000000-0000-0000-0000-000000000628','Deplasare în oraș',1,false),
('00000000-0000-0000-0000-000000000629','Revizie centrală termică',1,false),
('00000000-0000-0000-0000-000000000629','Deplasare în oraș',1,false)
) as v(job, nume, qty, incert)
join public.price_items p on p.denumire = v.nume and p.company_id = '00000000-0000-0000-0000-000000000001';

-- semnături (SVG de exemplu)
insert into public.signatures (job_id, svg, semnat_la)
select j.id,
 case (abs(hashtext(j.id::text)) % 3)
  when 0 then '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160"><path d="M20 110 C60 20 90 150 130 80 S200 40 230 100 S290 70 300 90" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/></svg>'
  when 1 then '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160"><path d="M30 100 C50 40 80 40 90 100 S120 140 150 70 S210 30 240 90 L290 60" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/></svg>'
  else '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160"><path d="M25 90 C70 130 90 30 140 90 S210 130 250 60 S285 80 300 70" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/></svg>'
 end,
 j.finished_at
from public.jobs j
where j.id::text like '00000000-0000-0000-0000-0000000006__' and j.status in ('semnata','facturata','incasata','finalizata');

-- devize emise (facturate / încasate), numerotate în ordinea închiderii
insert into public.invoices (company_id, job_id, numar, total, status, created_at)
select j.company_id, j.id, 'GD-' || lpad((100 + row_number() over (order by j.finished_at))::text, 6, '0'),
  round(coalesce((select sum(l.cantitate * l.pret * (1 + l.tva / 100)) from public.job_lines l where l.job_id = j.id), 0), 2),
  case when j.status = 'incasata' then 'incasata' else 'emisa' end,
  j.finished_at + interval '2 hours'
from public.jobs j
where j.id::text like '00000000-0000-0000-0000-0000000006__' and j.status in ('facturata','incasata');

-- tehnicieni pe hartă: traseu în ultimele minute pentru lucrările „în lucru”
insert into public.locations (id, technician_id, job_id, lat, lng, accuracy, created_at)
select gen_random_uuid(), j.technician_id, j.id,
       j.lat + (6 - g) * 0.00045 + (j.arrival_dist_m / 111000.0) * (g / 6.0),
       j.lng - (6 - g) * 0.00060,
       8 + g, now() - ((7 - g) * interval '4 minutes')
from public.jobs j, generate_series(1, 6) as g
where j.id::text like '00000000-0000-0000-0000-0000000006__' and j.status = 'in_lucru';

-- verificare: ar trebui să vezi mai mulți clienți și 32 lucrări noi
select (select count(*) from public.clients) as clienti,
       (select count(*) from public.jobs) as lucrari,
       (select count(*) from public.jobs where status = 'programata') as programate,
       (select count(*) from public.jobs where status = 'in_lucru') as in_lucru,
       (select count(*) from public.jobs where status = 'semnata') as de_aprobat,
       (select count(*) from public.invoices where status = 'emisa') as neincasate,
       (select count(*) from public.invoices where status = 'incasata') as incasate;

-- PENTRU DEMO CU REGULA DE DISTANȚĂ: mută o lucrare programată lângă tine (coordonate din Google Maps,
-- click dreapta pe locul tău → prima linie). Apoi tehnicianul o poate porni de acolo.
-- update public.jobs set lat = 46.7700, lng = 23.5900
-- where id = '00000000-0000-0000-0000-000000000601';
