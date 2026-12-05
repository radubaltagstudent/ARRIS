# Erori frecvente și ce faceți

**Regula:** copiați **tot textul** erorii (nu o reformulați) și trimiteți-l în grup, cu: cine sunteți, ce pas, ce comandă. P1 le strânge și le trimite într-un singur mesaj lui Claude.

| Simptom | Cauză probabilă | Ce faci |
|---|---|---|
| `npm install` dă erori de versiuni | Versiuni de pachete incompatibile | Trimite tot textul; nu folosi `--force` fără acord |
| `npx expo export` eșuează cu „Unable to resolve module …” | Un pachet nu s-a instalat | Rulează din nou comanda `npx expo install …` din ghidul P1 și trimite eroarea dacă persistă |
| Build EAS eșuat | Plugin/permisiune/versiune | Deschide build-ul pe expo.dev → „Build logs”, copiază ultimele ~40 de linii |
| Aplicația se deschide și se închide imediat | Eroare la pornire | Conectează telefonul la laptop și rulează `adb logcat *:E` sau trimite captura și ora exactă |
| Login: „Email sau parolă greșite” | Parola nu e cea din Supabase | P2 verifică/resetează în Authentication → Users |
| Login: „Contul nu are profil în firmă” | `03_seed.sql` nu a rulat după crearea conturilor | P2 rulează `03_seed.sql` |
| Lista de lucrări e goală | Seed-ul nu a rulat sau nu e conectat la proiectul bun | P2 verifică `jobs` în Table Editor; P1 verifică URL-ul din `config.js` |
| Dashboard: pagină albă | Eroare JavaScript | F12 → Console, copiază prima eroare roșie |
| Dashboard: „permission denied” / liste goale | Reguli de acces (RLS) sau cont greșit | Verifică să fii logat ca patron; P2 verifică că `02_rls_storage.sql` a rulat |
| Dictare cu internet → „Neautentificat” | „Verify JWT” activ pe funcție | P2 îl oprește (ghid P2, pasul 4) |
| Dictare cu internet → 429 | Limita gratuită Gemini | Așteaptă un minut; rezerva se încearcă automat |
| Locația nu merge cu ecranul stins | Permisiune sau economisire baterie | „Permite tot timpul”, bateria „Nerestricționat” (ghid P3) |
| Pozele rămân „în telefon” | Nu a revenit semnalul sau sincronizarea e blocată | Apasă „Sincronizează”; dacă bara arată o eroare, copiaz-o |
| Poze „eșuate” | Fișierul a dispărut din memoria cache | Refă poza; raportează ca bug |
| Vercel: „Build failed” | Root Directory greșit | Setează `web` ca Root Directory |
| GitHub: „file too large” / prea multe fișiere | Upload prea mare | Urcă folderele pe rând; nu urca `node_modules` |

Dacă o eroare nu se rezolvă în 20–30 de minute, nu mai încercați singuri: trimiteți ce ați încercat și textul exact.
