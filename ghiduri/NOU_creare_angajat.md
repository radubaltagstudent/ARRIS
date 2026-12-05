# Funcția nouă: creare-angajat (pentru P2)

Fără ea, butonul „Angajat nou” din web (pagina Echipă) dă eroare. Restul aplicației merge.

1. Supabase → **Edge Functions → Deploy a new function → Via Editor**.
2. Nume exact: `creare-angajat`.
3. Lipește tot conținutul din `supabase/functions/creare-angajat/index.ts` și apasă **Deploy**.
4. În setările funcției: **Verify JWT with legacy secret = OFF** (ca la `dictare`).
5. Cheia service role se pune automat de Supabase; nu setezi nimic.

Test: web → Echipă → Angajat nou → completezi → apare mesajul cu emailul și parola. Cu acele date te loghezi în aplicația mobilă.

# Ce s-a schimbat
- Web: pagini noi **Clienți** (ultima revizie, semnal după 12 luni; schimbi `REVIZIE_LUNI` în `web/src/util.js`) și **Echipă**.
- Mobil: checklistul a fost înlocuit cu un wizard în 3 pași (poză înainte, ce ai făcut, poză după) care la Finalizare generează devizul cu AI. Trebuie APK nou.
