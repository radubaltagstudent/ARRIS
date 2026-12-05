// Creează cont de angajat (auth + rând în public.users). Doar proprietarul poate apela.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const raspuns = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const token = (req.headers.get('Authorization') || '').replace('Bearer ', '');
    const { data: au } = await admin.auth.getUser(token);
    if (!au?.user) return raspuns({ error: 'Sesiune invalidă. Reautentifică-te.' }, 401);
    const { data: me } = await admin.from('users').select('company_id, rol').eq('id', au.user.id).single();
    if (!me || me.rol !== 'owner') return raspuns({ error: 'Doar proprietarul poate crea conturi.' }, 403);

    const { nume, telefon, email, parola } = await req.json();
    if (!nume || !email || !parola || String(parola).length < 6) return raspuns({ error: 'Date incomplete (parola: minim 6 caractere).' }, 400);

    const { data: cr, error } = await admin.auth.admin.createUser({ email, password: parola, email_confirm: true });
    if (error || !cr.user) {
      const m = error?.message || '';
      return raspuns({ error: /already|registered/i.test(m) ? 'Există deja un cont cu acest email.' : 'Nu am putut crea contul: ' + m }, 400);
    }
    const { error: e2 } = await admin.from('users').insert({
      id: cr.user.id, company_id: me.company_id, rol: 'technician', nume, telefon: telefon || null, email,
    });
    if (e2) {
      await admin.auth.admin.deleteUser(cr.user.id);
      return raspuns({ error: 'Nu am putut salva angajatul: ' + e2.message }, 400);
    }
    return raspuns({ ok: true, id: cr.user.id });
  } catch (e) {
    return raspuns({ error: String((e as Error).message || e) }, 500);
  }
});
