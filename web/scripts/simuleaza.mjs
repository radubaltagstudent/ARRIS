// Mută 2 tehnicieni pe hartă (SIMULARE pentru demo). Spune clar în pitch că mișcarea este simulată.
// Rulare, din folderul web/:   npm run simuleaza
// Necesită fișierul web/.env.simulare (NU se urcă pe GitHub), cu:
//   SUPABASE_URL=...  SUPABASE_KEY=...(publishable)  TECH1_PASSWORD=...  TECH2_PASSWORD=...
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_KEY;
const tehnicieni = [
  { email: 'tehnician1@polihack.test', parola: process.env.TECH1_PASSWORD },
  { email: 'tehnician2@polihack.test', parola: process.env.TECH2_PASSWORD },
];
if (!url || !key || tehnicieni.some((t) => !t.parola)) {
  console.error('Lipsesc valori în .env.simulare (SUPABASE_URL, SUPABASE_KEY, TECH1_PASSWORD, TECH2_PASSWORD).');
  process.exit(1);
}

const actori = [];
for (const t of tehnicieni) {
  const sb = createClient(url, key);
  const { data, error } = await sb.auth.signInWithPassword({ email: t.email, password: t.parola });
  if (error) {
    console.error('Autentificare eșuată pentru', t.email, error.message);
    process.exit(1);
  }
  const { data: job } = await sb.from('jobs').select('id, lat, lng').eq('technician_id', data.user.id).in('status', ['in_lucru', 'programata']).order('programat_la').limit(1).maybeSingle();
  actori.push({ sb, id: data.user.id, job: job?.id ?? null, lat: (job?.lat ?? 46.77) + 0.01, lng: (job?.lng ?? 23.59) - 0.01, tinta: job ? { lat: job.lat, lng: job.lng } : null, email: t.email });
  console.log('Conectat:', t.email);
}

console.log('Simulare pornită. Oprire: Ctrl+C');
setInterval(async () => {
  for (const a of actori) {
    // se apropie treptat de lucrare, cu puțin zgomot
    if (a.tinta) {
      a.lat += (a.tinta.lat - a.lat) * 0.12 + (Math.random() - 0.5) * 0.0003;
      a.lng += (a.tinta.lng - a.lng) * 0.12 + (Math.random() - 0.5) * 0.0003;
    } else {
      a.lat += (Math.random() - 0.5) * 0.001;
      a.lng += (Math.random() - 0.5) * 0.001;
    }
    const { error } = await a.sb.from('locations').insert({ id: crypto.randomUUID(), technician_id: a.id, job_id: a.job, lat: a.lat, lng: a.lng, accuracy: 8 });
    if (error) console.error(a.email, error.message);
  }
}, 3000);
