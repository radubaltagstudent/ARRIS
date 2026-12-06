// Funcția AI „dictare”: transformă textul dictat de tehnician în linii de deviz.
// AI-ul NU inventează prețuri: alege doar articole din lista firmei (price_items).
// Prețurile le pune aplicația din lista patronului.
//
// Secret necesar (Edge Functions -> Secrets):  GEMINI_API_KEY
// Opțional:                                    GEMINI_MODEL  (implicit gemini-3.5-flash-lite)
// Deploy cu „Verify JWT” OPRIT (autentificarea se verifică mai jos, cu tokenul utilizatorului).
import { createClient } from 'npm:@supabase/supabase-js@2';

const MODELE = [
  Deno.env.get('GEMINI_MODEL') ?? 'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
];

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const SYSTEM = `Ești asistent pentru un instalator din România (centrale termice și instalații sanitare).
Primești textul dictat de instalator (poate avea greșeli de transcriere) și lista de articole ale firmei, în formatul:
id | denumire | tip | unitate | sinonime.
Sarcină: găsește ce piese, manoperă și deplasări a folosit și potrivește fiecare element cu UN articol din listă.
Reguli:
- Folosește DOAR id-uri din listă. Nu inventa articole și nu scrie prețuri.
- Cantitatea este numărul de unități ale articolului (la manoperă pe oră: numărul de ore; „o oră și jumătate” = 1.5; „două ore” = 2).
- Dacă dictarea spune „urgență” la manoperă, folosește articolul de manoperă de urgență.
- Dacă spune doar „manoperă” fără ore, folosește articolul de manoperă pe oră cu cantitatea 1 și incert true.
- Dacă nu ești sigur că un articol corespunde (ex.: mărime lipsă sau ambiguă), pune incert true.
- Nu adăuga articole care nu sunt menționate.
- Acceptă doar lucrări de instalator care se regăsesc în lista de articole. Dacă textul nu are legătură cu munca unui instalator (ex.: „am plimbat câinele clientului”, „am schimbat casa”, glume, întrebări, orice altceva) sau nu se potrivește cu niciun articol din listă, răspunde {"relevant":false,"mesaj":"..."}, cu o frază scurtă în română care spune politicos că asta nu intră în serviciile firmei și cere să descrie lucrarea făcută (piese, manoperă, deplasare).
Răspunde DOAR cu JSON de forma {"relevant":true,"linii":[{"price_item_id":"...","cantitate":1,"incert":false}]} sau cu {"relevant":false,"mesaj":"..."}. Fără alt text.`;
const MESAJ_IRELEVANT = 'Asta nu intră în serviciile firmei. Descrie ce ai lucrat: piese montate sau schimbate, manoperă, deplasare.';

async function cheamaGemini(model: string, key: string, lista: string, text: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: `Lista de articole:\n${lista}\n\nText dictat:\n${text}` }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });
  if (!r.ok) {
    const detaliu = await r.text();
    throw Object.assign(new Error(`Gemini ${r.status}: ${detaliu.slice(0, 300)}`), { status: r.status });
  }
  const data = await r.json();
  const brut: string = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  const a = brut.indexOf('{');
  const b = brut.lastIndexOf('}');
  if (a < 0 || b < 0) throw new Error('Răspuns AI fără JSON');
  return JSON.parse(brut.slice(a, b + 1));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ eroare: 'Doar POST' }, 405);

  try {
    const auth = req.headers.get('Authorization') ?? '';
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: auth } },
    });
    const { data: u } = await sb.auth.getUser();
    if (!u?.user) return json({ eroare: 'Neautentificat' }, 401);

    const { text } = await req.json();
    if (!text || typeof text !== 'string' || text.trim().length < 3) return json({ linii: [] });
    if (text.length > 2000) return json({ eroare: 'Text prea lung' }, 400);

    // lista de prețuri a firmei utilizatorului (regulile de acces o limitează la firma lui)
    const { data: items, error } = await sb.from('price_items').select('id,denumire,tip,unitate,sinonime');
    if (error) throw error;
    const valide = new Set((items ?? []).map((i) => i.id));
    const lista = (items ?? [])
      .map((i) => `${i.id} | ${i.denumire} | ${i.tip} | ${i.unitate} | ${i.sinonime ?? ''}`)
      .join('\n');

    const key = Deno.env.get('GEMINI_API_KEY');
    if (!key) return json({ eroare: 'GEMINI_API_KEY lipsește din Secrets' }, 500);

    let rezultat: { relevant?: boolean; mesaj?: string; linii?: { price_item_id: string; cantitate: number; incert?: boolean }[] } | null = null;
    let model = '';
    let ultimaEroare = '';
    for (const m of MODELE) {
      try {
        rezultat = await cheamaGemini(m, key, lista, text);
        model = m;
        break;
      } catch (e) {
        ultimaEroare = (e as Error).message;
        // 429 (limită) sau 5xx: încercăm modelul de rezervă; alte erori: la fel
      }
    }
    if (!rezultat) return json({ eroare: 'AI indisponibil acum: ' + ultimaEroare }, 503);

    if (rezultat.relevant === false) return json({ linii: [], irelevant: true, mesaj: rezultat.mesaj || MESAJ_IRELEVANT, model });

    const linii = (rezultat.linii ?? [])
      .filter((l) => valide.has(l.price_item_id))
      .map((l) => ({
        price_item_id: l.price_item_id,
        cantitate: Number(l.cantitate) > 0 ? Number(l.cantitate) : 1,
        incert: !!l.incert,
      }));
    if (linii.length === 0) return json({ linii: [], irelevant: true, mesaj: MESAJ_IRELEVANT, model });
    return json({ linii, model });
  } catch (e) {
    return json({ eroare: 'Nu am putut genera devizul: ' + (e as Error).message }, 500);
  }
});
