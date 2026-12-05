# Ghid P2: backend (Supabase + AI), în ~45 minute

Tu rulezi tot ce ține de baza de date. Nimeni altcineva nu scrie în Supabase.

## 0. Alegi: proiect nou (recomandat) sau cel existent

- **Proiect nou (recomandat):** nu pierzi nimic din cel vechi. Creează `polihack-v2` (regiunea Frankfurt sau cea mai apropiată UE). Din *Project Settings → API Keys* copiază **Project URL** și cheia **publishable** și trimite-le **lui P1** (sunt publice). P1 le pune în `mobile/src/config.js` și `web/src/config.js` ÎNAINTE de build.
- **Același proiect:** rulezi mai întâi `sql/00_reset_optional.sql`, care **șterge** tabelele vechi (date de test inventate). Fă asta doar dacă ești sigur.

## 1. Schema și regulile de acces

În Supabase: **SQL Editor → New query**, lipești conținutul fișierului, apeși **Run**. Un fișier pe rând, în ordine:

1. (doar dacă ai ales „același proiect”) `sql/00_reset_optional.sql`
2. `sql/01_schema.sql` → trebuie să scrie „Success. No rows returned”.
3. `sql/02_rls_storage.sql` → la fel. Creează și bucket-ul `fotografii` (public, pentru demo).

Dacă un fișier dă eroare, **oprește-te**, copiază tot textul erorii și trimite-l în grup. Nu rula următorul fișier.

## 2. Conturile de test

**Authentication → Users → Add user → Create new user.** Creezi 3 conturi, cu **Auto Confirm User** bifat:

| Email | Parola |
|---|---|
| `patron@polihack.test` | stabilită cu P4 (în afara chatului) |
| `tehnician1@polihack.test` | idem |
| `tehnician2@polihack.test` | idem |

Parolele trebuie să aibă minimum 6 caractere. Nu le scrie nicăieri unde le vede altcineva în afară de tine și P4.

## 3. Datele de test

SQL Editor → `sql/03_seed.sql` → Run. La final apare un rând cu numerele: **3 utilizatori, 8 clienți, 50 articole, 8 lucrări**. Dacă vezi mesajul „Lipsesc conturile de test”, nu ai creat toate cele 3 conturi (pasul 2).

Scriptul se poate rula din nou oricând: șterge și recreează firma de test, iar programările de „azi” se calculează față de ziua rulării. **Rulează-l din nou în dimineața demo-ului** ca lucrările să fie „de azi”.

## 4. Funcția AI

1. Cheia Gemini: aistudio.google.com → *Get API key*. **O păstrezi doar la tine.** Notează limitele din contul tău (cereri pe minut și pe zi).
2. În Supabase: **Edge Functions → Deploy a new function → Via Editor**. Nume exact: `dictare`. Lipești tot conținutul din `supabase/functions/dictare/index.ts` și apeși **Deploy**.
3. Setările funcției: oprește **„Verify JWT”** (la unele versiuni se numește „Verify JWT with legacy secret”). Funcția își verifică singură utilizatorul.
4. **Edge Functions → Secrets → Add new secret:** nume `GEMINI_API_KEY`, valoarea cheii. (Opțional: `GEMINI_MODEL`, implicit `gemini-3.5-flash-lite`; rezerva este `gemini-3.1-flash-lite`.)

## 5. Verificarea

Testul se face din aplicația Android (cere-i lui P3 sau P1 telefonul): deschizi o lucrare, apeși „Dictează ce ai lucrat”, scrii „am schimbat pompa de circulație și am lucrat două ore”, apoi „Generează devizul” cu internet. Dacă apar linii (de ex. „Pompă de circulație 25-60” + „Manoperă instalator 2”) și mesajul „generat de AI”, backendul funcționează.

| Simptom | Cauză probabilă |
|---|---|
| „Neautentificat” (401) | Nu ești logat sau ai lăsat „Verify JWT” activ |
| „GEMINI_API_KEY lipsește” | Nu ai adăugat secretul sau ai greșit numele |
| „AI indisponibil… 429” | Ai depășit limita gratuită: așteaptă un minut (rezerva se încearcă automat) |
| „AI indisponibil… 403 / denied” | Cheia/proiectul Google nu are acces: creează o cheie nouă în AI Studio |
| Linii goale | Textul nu conține nimic din listă; încearcă o frază de test |

**Atenție la date:** pe nivelul gratuit, furnizorul poate folosi datele trimise. Dictați **doar date inventate** (nume de clienți reali nu trebuie să apară).

## 6. La final
- Actualizează `02_P2_backend.txt` dacă s-a schimbat proiectul.
- Dacă ai creat un proiect nou: confirmă-i lui P1 că a pus valorile în ambele `config.js`.

## Date demo suplimentare (opțional, recomandat înainte de demo)

După `03_seed.sql`, rulezi `sql/06_date_demo_extra.sql` în SQL Editor. Adaugă 18 clienți și 32 de lucrări în toate stările: programate, una întârziată, două în lucru (tehnicieni pe hartă), semnate în așteptarea aprobării, facturate neîncasate și încasate pe 8 săptămâni. Se poate rula de mai multe ori, fără să șteargă datele din `03_seed.sql`. La final afișează un tabel cu totaluri (40 de lucrări în total cu cele din seed).

Pentru demo-ul cu regula de distanță, la finalul fișierului e o comandă (comentată) care mută prima lucrare programată lângă tine.
