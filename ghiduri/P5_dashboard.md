# Ghid P5: dashboardul web (local) și scenariul de test

Ai Node, npm, Edge și Windows 11. Dashboardul rulează pe laptopul tău pentru test; P1 îl publică separat pe Vercel.

## 1. Pornirea locală
Dezarhivează ZIP-ul (`C:\polihack5\FillTrack`) și, în PowerShell:

```powershell
cd C:\polihack5\FillTrack\web
npm install
npm run dev
```

Deschide `http://localhost:5173`. Dacă `npm install` dă eroare, copiază tot textul ei în grup.

## 2. Ce testezi, ca patron (`patron@polihack.test`)
| Pagină | Ce verifici |
|---|---|
| **Hartă** | 8 pini colorați după stare; tehnicianul „în lucru” apare ca pătrat albastru; panoul „Azi” are întârziate și în lucru |
| **Lucrări** | Filtre pe stare, tehnician și tip; căutare; etichete „Întârziată” / „Fără factură” / „În afara zonei” |
| **Lucrare nouă** | Alegi client, descriere, tip, tehnician, oră; „Caută adresa” pune pinul; click pe hartă îl mută; salvează; apare la tehnician (după sincronizare, max. 30 s) |
| **Devize de aprobat** | „Aprobă și trimite” trece lucrarea în facturată și apare la Neîncasate; „Închide fără factură” la lucrările fără factură |
| **Neîncasate** | Suma totală, vechimea în zile, „Marchează încasat”, memento WhatsApp |
| **Prețuri** | Editezi un preț, adaugi un articol, imporți linii din CSV |
| **Raportul clientului** | Din „Lucrare → Vezi raportul clientului”: se deschide fără cont, cu poze, deviz, semnătură, „Plătește online (demo)” |

## 3. Tehnicieni simulați pe hartă (pentru demo)
În `web`, creează fișierul `.env.simulare` (copie după `.env.simulare.example`) cu parolele conturilor de test (**nu-l urci pe GitHub**, e deja în `.gitignore`). Apoi:

```powershell
npm run simuleaza
```

Pătratele albastre se mișcă pe hartă. Oprește cu Ctrl+C. **În pitch spui că mișcarea este simulată.**

## 4. Scenariul de test tehnician → patron (de scris după pachet)
Scrie pe o foaie, în 8–10 puncte: ce face tehnicianul pe telefon (în ordine) și ce trebuie să vadă patronul pe dashboard după fiecare pas, cu timpii. Pornește de la `SCENARIU_DEMO.md`.

## 5. Raportează
Orice problemă, în formatul din regulile voastre (cine ești, pagina, ce ai apăsat, eroarea exactă din consolă: F12 → Console, captură).
