# FillTrack: pachetul complet (backend + aplicația Android + dashboard)

Aplicația „de la lucrare la bani, în aceeași zi”: tehnicianul lucrează pe telefon (și fără semnal), patronul vede totul pe un dashboard web.

## Ce conține ZIP-ul

| Folder | Ce este | Cine îl folosește |
|---|---|---|
| `sql/` | Scripturile pentru Supabase (schema, reguli de acces, date de test din fișierul 04) | **P2** |
| `supabase/functions/dictare/` | Funcția AI (Gemini): dictare → linii de deviz | **P2** |
| `mobile/` | Aplicația Android (Expo / React Native) | **P1** face build-ul, **P3** o instalează |
| `web/` | Dashboardul patronului + pagina publică a clientului | **P5** o pornește local, **P1** o publică pe Vercel |
| `ghiduri/` | Un ghid pe persoană, checklist de testare, erori frecvente, scenariul de demo | toți |

## Ordinea de lucru (respectați-o)

1. **P2:** backendul (`ghiduri/P2_backend.md`). Fără el aplicația nu are cu ce vorbi. ~45 min.
2. **P1:** construiește APK-ul și publică dashboardul (`ghiduri/P1_apk_si_vercel.md`). Poate începe în paralel cu P2, dar APK-ul se testează abia după ce P2 e gata.
3. **P5:** pornește dashboardul local și testează (`ghiduri/P5_dashboard.md`).
4. **P3:** instalează APK-ul și parcurge `ghiduri/CHECKLIST_TESTARE.md`.
5. **P4:** verifică datele în Supabase și în aplicație (`ghiduri/P4_verificare_date.md`).
6. **Toți:** repetați demo-ul (`ghiduri/SCENARIU_DEMO.md`) și înregistrați videoclipul de rezervă (P3).

## Conturi de test (parolele le știu doar P2 și P4, NU se scriu în chat sau pe GitHub)

| Rol | Email |
|---|---|
| Patron | `patron@polihack.test` |
| Tehnician 1 (Andrei Ionescu) | `tehnician1@polihack.test` |
| Tehnician 2 (Radu Marin) | `tehnician2@polihack.test` |

## Ce face aplicația

**Tehnician (Android):** vede lucrările lui → navighează la adresă → „Am ajuns” (ora și GPS-ul se salvează, cu avertisment dacă e la peste 150 m de adresă) → poze înainte → pași de făcut (checklist pe tip de lucrare) → dictează ce a lucrat (AI-ul propune liniile de deviz din lista de prețuri a firmei) → poze după → clientul semnează cu degetul. Totul se salvează întâi pe telefon și se trimite automat când revine semnalul. Locația se partajează în fundal, cu notificare permanentă, doar cât lucrarea e activă.

**Patron (web):** hartă cu lucrările colorate după stare și tehnicienii live; „Azi” (întârziate, în lucru, de aprobat); creare lucrare cu adresa pe hartă; lucrări filtrabile; devize de aprobat („Aprobă și trimite” sau „Închide fără factură” la revizii și verificări); sume neîncasate cu vechime; lista de prețuri editabilă (cu import CSV); pagina publică pentru client, cu poze, deviz, semnătură și butonul „Plătește online” demo.

**Stările unei lucrări:** `programata → in_lucru → semnata → facturata → incasata`, plus `finalizata` pentru lucrările fără factură (extensie adoptată de echipă).

## Ce NU este (spuneți-o sincer în pitch)

- Devizul este un **document de lucru, nu factură fiscală**. Emiterea facturii legale (SmartBill, Oblio, e-Factura) este pasul următor.
- Butonul „Plătește online” este **demo**: nu mută bani.
- Mișcarea tehnicienilor pe hartă în demo (scriptul `web/scripts/simuleaza.mjs`) este **simulată**; cea reală vine de pe telefon.
- Cota TVA 21% este **provizorie**, nefiind confirmată cu un contabil.
- Pozele sunt într-un bucket public pentru demo. Într-un produs real: bucket privat cu linkuri semnate.
- AI-ul gratuit (Gemini) are limite de cereri și poate greși termenii tehnici. Tehnicianul verifică întotdeauna liniile.
- Codul a fost scris fără a putea fi rulat pe un telefon. **La primul build apar erori; trimiteți-le complete** (vezi `ghiduri/ERORI_FRECVENTE.md`).

## Reguli (din planul vostru)

- Doar **P1** urcă cod pe GitHub. Nimeni altcineva nu editează cod.
- **Secretele** (cheia Gemini, `service_role`, parola bazei de date, parolele conturilor) nu apar în chat, în fișiere sau pe GitHub. Cheile PUBLICE (Project URL și `publishable`) sunt deja în `config.js`.
- Orice corectură vine de la Claude ca fișier întreg; P1 îl pune în repo.

## Noutăți în această versiune
- Numele aplicației este **FillTrack**.
- Tehnicianul nu poate porni lucrarea dacă e la peste 200 m de adresă: `ghiduri/REGULA_DISTANTA.md`.
- P2 rulează `sql/04_verifica_si_repara_stocarea.sql` și `sql/05_blocare_distanta.sql` (dacă baza există deja).
- Include reparațiile pentru poze și pentru AI după reconectare.

## Versiunea finală: ce conține
- **Aplicația mobilă** are interfața nouă (dark, Space Grotesk) și `package.json` complet. Pornire: vezi `ghiduri/P1_apk_si_vercel.md`, secțiunea B (doar `npm install` și `eas build`).
- **Dashboardul web** are interfața dark cu bară laterală și logoul final.
- **Funcții incluse:** regula de distanță (nu pornești lucrarea la peste 200 m de adresă), trimiterea pozelor cu reîncercare, AI care completează devizul după reconectare, urmărire locație, semnătură, plată demo.
- **Nu mai există pagina „Test AI”.** Dictarea cu AI se testează din aplicația Android.
- Pentru un demo mai realist, P2 rulează și `sql/06_date_demo_extra.sql` (clienți și lucrări suplimentare).
