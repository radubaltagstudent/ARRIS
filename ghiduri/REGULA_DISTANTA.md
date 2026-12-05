# Regula de distanță: tehnicianul nu poate porni lucrarea dacă e prea departe

## Cum funcționează
- Când tehnicianul apasă **„Am ajuns”**, aplicația ia locația GPS și o compară cu adresa lucrării.
- **Până la 150 m:** lucrarea pornește normal.
- **150–200 m:** lucrarea pornește, dar patronul vede avertismentul „În afara zonei”.
- **Peste 200 m:** lucrarea **nu pornește**. Tehnicianul vede cât e de departe și are buton „Navighează”.
- Din distanță se scade precizia GPS-ului (maximum 100 m), ca să nu fie blocat cineva care e de fapt la adresă.
- **Fără locație** (GPS oprit sau permisiune refuzată), lucrarea nu pornește. Mesajul îl trimite la setări.
- Lucrările **fără coordonate** pe adresă se pot porni (nu avem cu ce compara).
- Serverul verifică și el: refuză pornirea dacă locația trimisă e la peste 500 m (marjă pentru precizia GPS). Valorile sunt `MAX_START_M` în `mobile/src/config.js` (200) și în `sql/05_blocare_distanta.sql` (500).

## P2 (o singură dată)
Dacă baza de date există deja: **SQL Editor → New query**, lipești `sql/05_blocare_distanta.sql`, **Run**. Trebuie să apară „ok: regula de distanță este activă”. La un proiect nou, regula e deja în `01_schema.sql`.

## Cum testăm acasă (tehnicienii nu sunt la adresele din seed)
Lucrările din seed au adrese reale, deci un tester de acasă va fi blocat. Asta e corect. Pentru test:
1. Patronul creează din dashboard o **lucrare nouă** cu adresa unde stă testerul, sau
2. P2 mută o lucrare lângă tester, în SQL Editor (coordonatele se iau din Google Maps, click dreapta pe locul testerului):
```sql
update public.jobs set lat = 44.0000, lng = 26.0000
where id = (select id from public.jobs where status = 'programata' order by programat_la limit 1);
```
3. Test de blocare: testerul rămâne la distanță și apasă „Am ajuns”. Trebuie să vadă „Ești prea departe de adresă”.

## Pentru demo
Pregătește o lucrare cu adresa exact unde se face demonstrația. Arată și blocarea: ia telefonul în altă sală și apasă „Am ajuns”.
