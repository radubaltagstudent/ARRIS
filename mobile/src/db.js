// Baza de date LOCALĂ (SQLite) de pe telefon. Tot ce face tehnicianul se scrie
// întâi aici, deci aplicația merge fără semnal. Sincronizarea (sync.js) trimite
// datele spre Supabase când revine conexiunea.
import * as SQLite from 'expo-sqlite';

const SCHEMA = `
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY, client_nume TEXT, client_telefon TEXT, descriere TEXT, adresa TEXT,
  lat REAL, lng REAL, tip_lucrare TEXT, programat_la TEXT, necesita_factura INTEGER DEFAULT 1,
  status TEXT, dictare_text TEXT, checklist TEXT DEFAULT '[]', started_at TEXT, finished_at TEXT,
  arrival_lat REAL, arrival_lng REAL, arrival_dist_m INTEGER, in_afara_zonei INTEGER DEFAULT 0,
  observatii TEXT, dirty INTEGER DEFAULT 0, lines_dirty INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS job_lines (
  id TEXT PRIMARY KEY, job_id TEXT, price_item_id TEXT, denumire TEXT, cantitate REAL,
  pret REAL, tva REAL, sursa TEXT, incert INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY, job_id TEXT, tip TEXT, uri TEXT, url TEXT,
  uploaded INTEGER DEFAULT 0, created_at TEXT
);
CREATE TABLE IF NOT EXISTS signatures (job_id TEXT PRIMARY KEY, svg TEXT, semnat_la TEXT, synced INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS locations (
  id TEXT PRIMARY KEY, job_id TEXT, lat REAL, lng REAL, accuracy REAL, created_at TEXT, synced INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS price_items (
  id TEXT PRIMARY KEY, denumire TEXT, tip TEXT, unitate TEXT, pret REAL, tva REAL, sinonime TEXT
);
CREATE TABLE IF NOT EXISTS templates (tip_lucrare TEXT, nr INTEGER, pas TEXT);
`;

let dbPromise = null;
export function getDb() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('filltrack.db').then(async (db) => {
      await db.execAsync(SCHEMA);
      // migrări: coloane adăugate ulterior (se ignoră dacă există deja)
      for (const sql of [
        'ALTER TABLE photos ADD COLUMN attempts INTEGER DEFAULT 0',
        'ALTER TABLE photos ADD COLUMN error TEXT',
        'ALTER TABLE jobs ADD COLUMN ai_pending INTEGER DEFAULT 0',
      ]) {
        try { await db.execAsync(sql); } catch (e) { /* coloana există deja */ }
      }
      return db;
    });
  }
  return dbPromise;
}

export async function all(sql, params = []) {
  const db = await getDb();
  return db.getAllAsync(sql, params);
}
export async function get(sql, params = []) {
  const db = await getDb();
  return db.getFirstAsync(sql, params);
}
export async function run(sql, params = []) {
  const db = await getDb();
  return db.runAsync(sql, params);
}
export async function tx(fn) {
  const db = await getDb();
  await db.withTransactionAsync(fn);
}

export async function kvGet(k) {
  const r = await get('SELECT v FROM kv WHERE k = ?', [k]);
  return r ? r.v : null;
}
export async function kvSet(k, v) {
  if (v === null || v === undefined) return run('DELETE FROM kv WHERE k = ?', [k]);
  return run('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', [k, String(v)]);
}
