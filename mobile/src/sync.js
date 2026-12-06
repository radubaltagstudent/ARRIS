// Sincronizare: trage datele de pe server (pull) și trimite ce s-a făcut offline (push).
// Ordinea la trimitere: poze -> linii -> semnătură -> locații -> lucrare (starea la urmă),
// ca patronul să vadă lucrarea „semnată” abia când are toate dovezile.
import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { supabase } from './supabase';
import { all, get, run, tx, kvGet } from './db';
import { SUPABASE_URL, SUPABASE_KEY } from './config';
import { uuid as uuidLocal } from './util';

// metoda a doua de încărcare a pozelor (fișier direct, fără memorie): expo-file-system
let FS = null;
try { FS = require('expo-file-system/legacy'); } catch (e) { FS = null; }
if (!FS || !FS.uploadAsync) {
  try { FS = require('expo-file-system'); } catch (e) { FS = null; }
}

export const state = { online: false, syncing: false, lastSync: null, lastError: null, pending: 0, failedPhotos: 0, lastPhotoError: null, aiPending: 0 };
const listeners = new Set();
export function subscribe(fn) {
  listeners.add(fn);
  fn({ ...state });
  return () => listeners.delete(fn);
}
function emit() {
  const snap = { ...state };
  listeners.forEach((f) => f(snap));
}

const n = async (sql, params = []) => (await get(sql, params))?.n || 0;
export async function countPending() {
  const jobs = await n('SELECT COUNT(*) AS n FROM jobs WHERE dirty = 1 OR lines_dirty = 1');
  const photos = await n('SELECT COUNT(*) AS n FROM photos WHERE uploaded = 0');
  const sigs = await n('SELECT COUNT(*) AS n FROM signatures WHERE synced = 0');
  const locs = await n('SELECT COUNT(*) AS n FROM locations WHERE synced = 0');
  state.failedPhotos = await n('SELECT COUNT(*) AS n FROM photos WHERE uploaded = 2');
  state.aiPending = await n('SELECT COUNT(*) AS n FROM jobs WHERE ai_pending = 1');
  state.pending = jobs + photos + sigs;
  state.pendingLocations = locs;
  return state.pending;
}

async function me() {
  const m = await kvGet('me');
  return m ? JSON.parse(m) : null;
}

// ---------------------------------------------------------------- PULL
let pulling = false;
// Împrumută pull() fără să ruleze de două ori în paralel
async function pullOnce() {
  if (pulling) return;
  pulling = true;
  try {
    await pull();
  } finally {
    pulling = false;
  }
}

// Reîmprospătare rapidă a lucrărilor, independentă de trimiterea pozelor (care poate dura)
export async function refreshJobs() {
  if (!state.online || pulling) return;
  try {
    await pullOnce();
    state.lastSync = new Date().toISOString();
  } catch (e) {
    state.lastError = String(e?.message || e);
  }
  emit();
  notifyDataChanged();
}

export async function pull() {
  const u = await me();
  if (!u) return;

  const { data: jobs, error } = await supabase
    .from('jobs')
    .select('*, clients(nume, telefon)')
    .eq('technician_id', u.id)
    .in('status', ['programata', 'in_lucru', 'semnata'])
    .order('programat_la', { ascending: true });
  if (error) throw error;

  for (const j of jobs || []) {
    await run(
      `INSERT INTO jobs (id, client_nume, client_telefon, descriere, adresa, lat, lng, tip_lucrare, programat_la,
         necesita_factura, status, dictare_text, checklist, started_at, finished_at, arrival_lat, arrival_lng,
         arrival_dist_m, in_afara_zonei, observatii, dirty)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)
       ON CONFLICT(id) DO UPDATE SET client_nume=excluded.client_nume, client_telefon=excluded.client_telefon,
         descriere=excluded.descriere, adresa=excluded.adresa, lat=excluded.lat, lng=excluded.lng,
         tip_lucrare=excluded.tip_lucrare, programat_la=excluded.programat_la,
         necesita_factura=excluded.necesita_factura, status=excluded.status, dictare_text=excluded.dictare_text,
         checklist=excluded.checklist, started_at=excluded.started_at, finished_at=excluded.finished_at,
         arrival_lat=excluded.arrival_lat, arrival_lng=excluded.arrival_lng, arrival_dist_m=excluded.arrival_dist_m,
         in_afara_zonei=excluded.in_afara_zonei, observatii=excluded.observatii
       WHERE jobs.dirty = 0`,
      [
        j.id, j.clients?.nume ?? '', j.clients?.telefon ?? '', j.descriere, j.adresa, j.lat, j.lng,
        j.tip_lucrare, j.programat_la, j.necesita_factura ? 1 : 0, j.status, j.dictare_text,
        JSON.stringify(j.checklist || []), j.started_at, j.finished_at, j.arrival_lat, j.arrival_lng,
        j.arrival_dist_m, j.in_afara_zonei ? 1 : 0, j.observatii,
      ]
    );
  }

  // curățenie: lucrările care nu mai sunt la tehnician (facturate, reasignate) și nu au nimic nesincronizat
  const ids = new Set((jobs || []).map((j) => j.id));
  const locale = await all('SELECT id FROM jobs WHERE dirty = 0 AND lines_dirty = 0');
  for (const l of locale) {
    if (ids.has(l.id)) continue;
    const pend =
      (await n('SELECT COUNT(*) AS n FROM photos WHERE job_id = ? AND uploaded = 0', [l.id])) +
      (await n('SELECT COUNT(*) AS n FROM signatures WHERE job_id = ? AND synced = 0', [l.id]));
    if (pend > 0) continue;
    await run('DELETE FROM jobs WHERE id = ?', [l.id]);
    await run('DELETE FROM job_lines WHERE job_id = ?', [l.id]);
    await run('DELETE FROM photos WHERE job_id = ?', [l.id]);
    await run('DELETE FROM signatures WHERE job_id = ?', [l.id]);
  }

  // lista de prețuri și checklist-urile firmei
  const { data: items, error: e2 } = await supabase
    .from('price_items')
    .select('id, denumire, tip, unitate, pret, tva, sinonime')
    .order('denumire');
  if (e2) throw e2;
  const { data: tpl, error: e3 } = await supabase
    .from('checklist_templates')
    .select('tip_lucrare, nr, pas')
    .order('nr');
  if (e3) throw e3;
  await tx(async () => {
    await run('DELETE FROM price_items');
    for (const i of items || []) {
      await run('INSERT INTO price_items (id, denumire, tip, unitate, pret, tva, sinonime) VALUES (?,?,?,?,?,?,?)', [
        i.id, i.denumire, i.tip, i.unitate, Number(i.pret), Number(i.tva), i.sinonime,
      ]);
    }
    await run('DELETE FROM templates');
    for (const t of tpl || []) {
      await run('INSERT INTO templates (tip_lucrare, nr, pas) VALUES (?,?,?)', [t.tip_lucrare, t.nr, t.pas]);
    }
  });

  // liniile de deviz salvate pe server, pentru lucrările fără linii locale
  for (const j of jobs || []) {
    const local = await get('SELECT lines_dirty FROM jobs WHERE id = ?', [j.id]);
    if (local?.lines_dirty) continue;
    const cnt = await n('SELECT COUNT(*) AS n FROM job_lines WHERE job_id = ?', [j.id]);
    if (cnt > 0) continue;
    const { data: ls } = await supabase.from('job_lines').select('*').eq('job_id', j.id);
    for (const l of ls || []) {
      await run(
        'INSERT OR IGNORE INTO job_lines (id, job_id, price_item_id, denumire, cantitate, pret, tva, sursa, incert) VALUES (?,?,?,?,?,?,?,?,?)',
        [l.id, l.job_id, l.price_item_id, l.denumire, Number(l.cantitate), Number(l.pret), Number(l.tva), l.sursa, l.incert ? 1 : 0]
      );
    }
  }
}

// ---------------------------------------------------------------- PUSH
const esteEroareDeRetea = (e) => /network|timeout|fetch|failed to|offline|abort/i.test(String(e?.message || e));

async function uploadViaRest(path, uri) {
  if (!FS || !FS.uploadAsync) throw new Error('expo-file-system lipsește');
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) throw new Error('Sesiune expirată: autentifică-te din nou (cu internet)');
  const res = await FS.uploadAsync(`${SUPABASE_URL}/storage/v1/object/fotografii/${path}`, uri, {
    httpMethod: 'POST',
    uploadType: FS.FileSystemUploadType.BINARY_CONTENT,
    headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_KEY, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' },
  });
  if (res.status < 200 || res.status >= 300) throw new Error(`Storage ${res.status}: ${String(res.body).slice(0, 220)}`);
}

async function pushPhotos() {
  const rows = await all('SELECT * FROM photos WHERE uploaded = 0 ORDER BY created_at');
  for (const p of rows) {
    const path = `${p.job_id}/${p.id}.jpg`;
    let ok = false;
    let eroare = '';
    // metoda 1: supabase-js cu FormData
    try {
      const form = new FormData();
      form.append('file', { uri: p.uri, name: `${p.id}.jpg`, type: 'image/jpeg' });
      const { error } = await supabase.storage.from('fotografii').upload(path, form, { contentType: 'image/jpeg', upsert: true });
      if (error) throw error;
      ok = true;
    } catch (e) {
      eroare = 'A: ' + String(e?.message || e);
    }
    // metoda 2: încărcare directă a fișierului prin REST
    if (!ok) {
      try {
        await uploadViaRest(path, p.uri);
        ok = true;
      } catch (e) {
        eroare += ' | B: ' + String(e?.message || e);
      }
    }
    if (ok) {
      const { data } = supabase.storage.from('fotografii').getPublicUrl(path);
      const { error: e2 } = await supabase.from('job_photos').upsert({
        id: p.id, job_id: p.job_id, tip: p.tip, url: data.publicUrl, created_at: p.created_at,
      });
      if (e2) {
        ok = false;
        eroare = 'job_photos: ' + e2.message;
      } else {
        await run('UPDATE photos SET uploaded = 1, url = ?, error = NULL WHERE id = ?', [data.publicUrl, p.id]);
        state.lastPhotoError = null;
        continue;
      }
    }
    // eșec: fără semnal reîncercăm la nesfârșit; cu semnal, după 6 încercări o marcăm „eșuată” (se poate reîncerca manual)
    if (!state.online) throw new Error('Fără semnal');
    state.lastPhotoError = eroare;
    await run('UPDATE photos SET attempts = COALESCE(attempts, 0) + 1, error = ?, uploaded = CASE WHEN COALESCE(attempts, 0) + 1 >= 6 THEN 2 ELSE 0 END WHERE id = ?', [eroare.slice(0, 500), p.id]);
  }
}

export async function retryFailedPhotos() {
  await run('UPDATE photos SET uploaded = 0, attempts = 0 WHERE uploaded = 2');
  await countPending();
  emit();
  syncAll();
}

// DICTARE OFFLINE -> DEVIZ AI: lucrările cu textul dictat și devizul nefăcut de AI primesc linii de la AI la revenirea semnalului
const ultimaIncercareAi = {};
async function runAiQueue() {
  const jobs = await all("SELECT id, dictare_text FROM jobs WHERE ai_pending = 1 AND status IN ('in_lucru', 'semnata')");
  for (const j of jobs) {
    const text = (j.dictare_text || '').trim();
    if (text.length < 3) {
      await run('UPDATE jobs SET ai_pending = 0 WHERE id = ?', [j.id]);
      continue;
    }
    if (Date.now() - (ultimaIncercareAi[j.id] || 0) < 15000) continue; // nu cerem AI-ului la fiecare sincronizare
    ultimaIncercareAi[j.id] = Date.now();
    let data;
    try {
      const r = await supabase.functions.invoke('dictare', { body: { text } });
      if (r.error) throw new Error(await mesajEroareAi(r.error));
      if (r.data && r.data.eroare) throw new Error(r.data.eroare);
      data = r.data;
    } catch (e) {
      state.lastError = 'AI: ' + String(e?.message || e);
      continue; // reîncercăm la următoarea sincronizare
    }
    if (data && data.irelevant) {
      // textul nu are legătură cu serviciile firmei: nu schimbăm devizul, nu mai reîncercăm
      state.lastError = 'AI: ' + (data.mesaj || 'text fără legătură cu serviciile firmei');
      await run('UPDATE jobs SET ai_pending = 0 WHERE id = ?', [j.id]);
      continue;
    }
    const items = await all('SELECT * FROM price_items');
    const existente = await all('SELECT * FROM job_lines WHERE job_id = ?', [j.id]);
    // păstrăm liniile manuale și pe cele confirmate de tehnician; înlocuim doar ghicitul local („incert”)
    const pastrate = existente.filter((l) => !(l.sursa === 'dictare' && l.incert));
    const avem = new Set(pastrate.map((l) => l.price_item_id));
    const noi = (data.linii || [])
      .map((l) => {
        const it = items.find((i) => i.id === l.price_item_id);
        return it && !avem.has(it.id)
          ? { id: Math.random().toString(16).slice(2) + Date.now().toString(16), price_item_id: it.id, denumire: it.denumire, cantitate: Number(l.cantitate) || 1, pret: it.pret, tva: it.tva, incert: l.incert ? 1 : 0 }
          : null;
      })
      .filter(Boolean);
    await tx(async () => {
      await run("DELETE FROM job_lines WHERE job_id = ? AND sursa = 'dictare' AND incert = 1", [j.id]);
      for (const l of noi) {
        await run('INSERT INTO job_lines (id, job_id, price_item_id, denumire, cantitate, pret, tva, sursa, incert) VALUES (?,?,?,?,?,?,?,?,?)', [
          uuidLocal(), j.id, l.price_item_id, l.denumire, l.cantitate, l.pret, l.tva, 'dictare', l.incert,
        ]);
      }
      await run('UPDATE jobs SET ai_pending = 0, lines_dirty = 1 WHERE id = ?', [j.id]);
    });
  }
}

async function pushLines() {
  const jobs = await all('SELECT id FROM jobs WHERE lines_dirty = 1');
  for (const j of jobs) {
    const ls = await all('SELECT * FROM job_lines WHERE job_id = ?', [j.id]);
    const { error: e1 } = await supabase.from('job_lines').delete().eq('job_id', j.id);
    if (e1) throw e1;
    if (ls.length > 0) {
      const rows = ls.map((l) => ({
        id: l.id, job_id: l.job_id, price_item_id: l.price_item_id, denumire: l.denumire,
        cantitate: l.cantitate, pret: l.pret, tva: l.tva, sursa: l.sursa, incert: !!l.incert,
      }));
      const { error: e2 } = await supabase.from('job_lines').insert(rows);
      if (e2) throw e2;
    }
    await run('UPDATE jobs SET lines_dirty = 0 WHERE id = ?', [j.id]);
  }
}

async function pushSignatures() {
  const rows = await all('SELECT * FROM signatures WHERE synced = 0');
  for (const s of rows) {
    const { error } = await supabase.from('signatures').upsert({ job_id: s.job_id, svg: s.svg, semnat_la: s.semnat_la });
    if (error) throw error;
    await run('UPDATE signatures SET synced = 1 WHERE job_id = ?', [s.job_id]);
  }
}

export async function flushLocations() {
  const u = await me();
  if (!u) return;
  const net = await NetInfo.fetch();
  if (!net.isConnected) return;
  for (let round = 0; round < 10; round++) {
    const rows = await all('SELECT * FROM locations WHERE synced = 0 ORDER BY created_at LIMIT 200');
    if (rows.length === 0) break;
    const payload = rows.map((l) => ({
      id: l.id, technician_id: u.id, job_id: l.job_id, lat: l.lat, lng: l.lng, accuracy: l.accuracy, created_at: l.created_at,
    }));
    const { error } = await supabase.from('locations').upsert(payload, { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw error;
    for (const l of rows) await run('UPDATE locations SET synced = 1 WHERE id = ?', [l.id]);
  }
  await run("DELETE FROM locations WHERE synced = 1 AND created_at < ?", [new Date(Date.now() - 86400000).toISOString()]);
}

async function pushJobs() {
  const rows = await all('SELECT * FROM jobs WHERE dirty = 1');
  for (const j of rows) {
    const { error } = await supabase
      .from('jobs')
      .update({
        status: j.status,
        started_at: j.started_at,
        finished_at: j.finished_at,
        arrival_lat: j.arrival_lat,
        arrival_lng: j.arrival_lng,
        arrival_dist_m: j.arrival_dist_m,
        in_afara_zonei: !!j.in_afara_zonei,
        dictare_text: j.dictare_text,
        observatii: j.observatii,
        checklist: JSON.parse(j.checklist || '[]'),
      })
      .eq('id', j.id);
    if (error) throw error;
    await run('UPDATE jobs SET dirty = 0 WHERE id = ?', [j.id]);
  }
}

// Fiecare pas rulează independent: dacă o poză nu se poate trimite, AI-ul și restul datelor continuă.
export async function push() {
  let prima = null;
  for (const pas of [pushPhotos, runAiQueue, pushLines, pushSignatures, flushLocations, pushJobs]) {
    try {
      await pas();
    } catch (e) {
      if (!prima) prima = e;
      if (!state.online) break; // semnalul a căzut: nu are rost să mergem mai departe
    }
  }
  if (prima) throw prima;
}

// mesajul real al funcției AI (supabase-js ascunde corpul erorii)
export async function mesajEroareAi(err) {
  try {
    const r = err?.context;
    if (r && typeof r.text === 'function') {
      const t = await r.text();
      try { const j = JSON.parse(t); return j.eroare || j.error || j.message || t; } catch (e) { return t; }
    }
  } catch (e) { /* ignorăm */ }
  return String(err?.message || err);
}

// ---------------------------------------------------------------- ORCHESTRARE
let syncStart = 0;
export async function syncAll() {
  if (!state.online) return;
  if (state.syncing && Date.now() - syncStart < 90000) return; // o sincronizare blocată nu mai oprește totul
  state.syncing = true;
  syncStart = Date.now();
  state.lastError = null;
  emit();
  try {
    try { await push(); } catch (e) { state.lastError = String(e?.message || e); }
    await pullOnce();
    state.lastSync = new Date().toISOString();
  } catch (e) {
    state.lastError = String(e?.message || e);
  }
  await countPending();
  state.syncing = false;
  emit();
  notifyDataChanged();
}

// ecranele se reîncarcă după sincronizare sau după o modificare locală
const dataListeners = new Set();
export function onDataChanged(fn) {
  dataListeners.add(fn);
  return () => dataListeners.delete(fn);
}
export function notifyDataChanged() {
  dataListeners.forEach((f) => f());
}
export async function localChanged() {
  await countPending();
  emit();
  notifyDataChanged();
  syncAll();
}

export function startAutoSync() {
  const unsubNet = NetInfo.addEventListener((s) => {
    const online = !!s.isConnected && s.isInternetReachable !== false;
    const wasOffline = !state.online;
    state.online = online;
    emit();
    if (online && wasOffline) syncAll();
  });
  const timer = setInterval(syncAll, 30000);
  // lucrările noi apar fără să tragi de ecran: verificare la 10 secunde, cât timp aplicația e deschisă
  const fast = setInterval(() => { if (AppState.currentState === 'active') refreshJobs(); }, 10000);
  // și imediat ce patronul atribuie sau schimbă o lucrare (dacă realtime e activ pe server)
  let canal = null;
  try {
    canal = supabase.channel('lucrari-mele').on('postgres_changes', { event: '*', schema: 'public', table: 'jobs' }, () => refreshJobs()).subscribe();
  } catch (e) { canal = null; }
  const appSub = AppState.addEventListener('change', (st) => {
    if (st === 'active') syncAll();
  });
  countPending().then(emit);
  return () => {
    unsubNet();
    clearInterval(timer);
    clearInterval(fast);
    if (canal) supabase.removeChannel(canal);
    appSub.remove();
  };
}
