# Ghid P1: build APK, GitHub și Vercel

Ai deja: Node, `eas-cli`, cont Expo (`radubaltag`), repo GitHub (`ARRIS`) și cont Vercel.

## A. Înainte de orice
1. Dezarhivează ZIP-ul în `C:\polihack5\FillTrack`.
2. **Dacă P2 a creat un proiect Supabase nou:** deschide `mobile\src\config.js` și `web\src\config.js` și înlocuiește `SUPABASE_URL` și `SUPABASE_KEY` cu valorile noi (publice) primite de la P2.

## B. Aplicația Android (APK)

Proiectul `mobile` vine **complet**, cu `package.json` (Expo SDK 58). Nu mai ai nevoie de `create-expo-app` și nici de `Copy-Item`.

În PowerShell, din folderul unde ai dezarhivat ZIP-ul (de exemplu `C:\polihack5\FillTrack`):

```powershell
cd C:\polihack5\FillTrack\mobile
dir
npm install
npx expo install expo-file-system
npx expo export --platform android
eas init
eas build -p android --profile preview
```

- După `dir` trebuie să vezi `App.js`, `package.json`, `app.json`, `eas.json`, `assets` și `src`. Dacă nu, ești în folderul greșit.
- `npx expo install expo-file-system` adaugă pachetul pentru trimiterea pozelor (metoda de rezervă) în versiunea potrivită.
- `npx expo export` e verificarea gratuită: dacă apare o eroare roșie, copiaz-o integral în grup.
- La `eas init` alege contul **radubaltag**. Dacă îți găsește proiectul existent `gatadeviz`, răspunde **y**. Identificatorul intern rămâne `ro.polihack.gatadeviz`, ca să refolosești proiectul și keystore-ul de data trecută; numele afișat e FillTrack.
- La „Generate a new Android Keystore?” → **Yes**.
- La final primești link și cod QR către APK. Fiind același identificator, noua versiune se instalează peste cea veche. Dacă Android refuză instalarea, dezinstalează mai întâi vechea aplicație.

**Limita planului gratuit:** build-urile sunt limitate pe lună. Orice corectură înseamnă un build nou, așa că strânge mai multe corecturi înainte.

## C. Codul pe GitHub (doar tu)

1. github.com → repo `ARRIS` → **Add file → Upload files**.
2. Trage din `C:\polihack5\FillTrack` folderele `mobile`, `web`, `sql`, `supabase`, `ghiduri` și fișierul `00_CITESTE_PRIMA.md`. **Nu urca `node_modules`** (nici nu există în ZIP).
3. Dacă interfața limitează numărul de fișiere, urcă folderele pe rând. **Commit changes.**
4. Repo-ul rămâne **privat**. În el nu trebuie să existe parole sau chei secrete (cele din `config.js` sunt publice).

## D. Dashboardul pe Vercel

1. vercel.com → **Add New → Project** → alege `ARRIS` (la prima conectare apasă „Adjust GitHub App Permissions” și bifează repo-ul).
2. **Root Directory:** `web`. Framework: Vite (se detectează). Nu e nevoie de variabile de mediu, valorile sunt deja în `config.js`.
3. **Deploy.** După 1–2 minute ai linkul de forma `https://ceva.vercel.app`.
4. Trimite linkul în grup: P5 îl folosește la teste, patronul din demo îl deschide direct.
5. Linkurile de raport pentru clienți se generează singure pe acest domeniu (`/r/...`).

Orice schimbare urcată pe GitHub republică dashboardul automat.

## E. Dacă ceva pică
- Build APK eșuat: deschide linkul build-ului pe expo.dev, la „Build logs”, și copiază ultimele ~40 de linii cu eroarea.
- Plan B din planul vostru: rulezi aplicația în **Expo Go** (`npx expo start`). Atenție: în Expo Go **nu merg** locația în fundal și dictarea în aplicație, iar înregistrezi ecranul cu demo-ul.
- `eas` te cere să te loghezi: `eas login`.
