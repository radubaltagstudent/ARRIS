# Ghid P4: verificarea datelor (după ce P2 a rulat SQL-ul)

Datele din fișierul tău 04 sunt deja în scripturile SQL. Tu verifici că au ajuns corect.

## 1. În Supabase (Table Editor; cere acces la P2, doar citire)
| Tabel | Ce trebuie să vezi |
|---|---|
| `users` | 3 rânduri: 1 `owner`, 2 `technician`, emailurile `...@polihack.test` |
| `clients` | 8 clienți din Cluj-Napoca, cu `lat`/`lng` completate |
| `price_items` | 50 de articole, cu `sinonime` completate |
| `checklist_templates` | 23 de rânduri (revizie 6, reparatie 6, montaj 6, verificare 5) |
| `jobs` | 8 lucrări: `programata` (2), `in_lucru` (1), `semnata` (2), `facturata` (2), `incasata` (1). Starea `finalizata` apare abia după ce patronul închide fără factură lucrarea „Atelier Lemn Fin SRL” |
| `job_lines` | 11 linii de deviz |
| `invoices` | 3 rânduri (2 facturate, 1 încasată) |

## 2. În aplicația Android (login `tehnician1@polihack.test`)
- Vezi **Andrei Ionescu**; la „Programate”: „Familia Pop”; la „În lucru”: „Cabinet Stomatologic DentaVita”.
- Pe lucrare apar tipul („Reparație”) și pașii din checklist, iar numele aplicației e **FillTrack**.
- Login ca `tehnician2@polihack.test` (Radu Marin): vezi „Școala Gimnazială Lumina Cluj” (programată, 09:00 azi; este **întârziată** dacă ai rulat scriptul după ora 09:15), „Asociația de Proprietari Primăverii 8” (semnată) și „Atelier Lemn Fin SRL” (semnată, **fără factură**).

## 3. Pe dashboard (login patron)
- Harta arată 8 pini în Cluj-Napoca, cu culorile stărilor.
- „Devize de aprobat”: 2 lucrări semnate; la „Atelier Lemn Fin SRL” butonul e **„Închide fără factură”**.
- „Neîncasate”: 2 lucrări facturate (vechime 10 și 18 zile) și totalul lor.

Orice nepotrivire (nume, culori, texte, coordonate) o raportezi în grup, cu numele tabelului și al rândului.
