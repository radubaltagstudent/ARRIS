import { supabase } from './supabase';

export const STATUS = {
  programata: { label: 'Programată', color: '#8A94A0' },
  in_lucru: { label: 'În lucru', color: '#4DA3E0' },
  semnata: { label: 'Semnată', color: '#F5C542' },
  facturata: { label: 'Facturată', color: '#A78BFA' },
  incasata: { label: 'Încasată', color: '#3FBF82' },
  finalizata: { label: 'Finalizată', color: '#8E9AF0' },
};
export const TIPURI = { revizie: 'Revizie', reparatie: 'Reparație', montaj: 'Montaj', verificare: 'Verificare' };

export const money = (n) => (Number(n) || 0).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' lei';
export const lineTotal = (l) => Number(l.cantitate) * Number(l.pret) * (1 + Number(l.tva || 0) / 100);
export const linesTotal = (ls) => Math.round((ls || []).reduce((s, l) => s + lineTotal(l), 0) * 100) / 100;

export const fmtDT = (iso) => (iso ? new Date(iso).toLocaleString('ro-RO', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-');
export const fmtD = (iso) => (iso ? new Date(iso).toLocaleDateString('ro-RO') : '-');
export const minutesBetween = (a, b) => (a && b ? Math.round((new Date(b) - new Date(a)) / 60000) : null);
export const daysSince = (iso) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : 0);

export const isLate = (j) => j.status === 'programata' && j.programat_la && new Date(j.programat_la).getTime() < Date.now() - 15 * 60000;

export const linkClient = (id) => `${window.location.origin}/r/${id}`;
export const whatsapp = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;

// Aprobă devizul: creează „factura” (document de lucru, nu factură fiscală) și trece lucrarea în „facturata”
export async function aprobaDeviz(job, lines) {
  const { count } = await supabase.from('invoices').select('id', { count: 'exact', head: true });
  const numar = 'GD-' + String((count || 0) + 1).padStart(6, '0');
  const { error } = await supabase.from('invoices').upsert(
    { company_id: job.company_id, job_id: job.id, numar, total: linesTotal(lines), status: 'emisa' },
    { onConflict: 'job_id' }
  );
  if (error) throw error;
  const { error: e2 } = await supabase.from('jobs').update({ status: 'facturata' }).eq('id', job.id);
  if (e2) throw e2;
}

export async function inchideFaraFactura(job) {
  const { error } = await supabase.from('jobs').update({ status: 'finalizata' }).eq('id', job.id);
  if (error) throw error;
}

export async function marcheazaIncasat(jobId) {
  const { error } = await supabase.from('jobs').update({ status: 'incasata' }).eq('id', jobId);
  if (error) throw error;
  await supabase.from('invoices').update({ status: 'incasata' }).eq('job_id', jobId);
}

// ---- clienți: evidența reviziilor ----
export const REVIZIE_LUNI = 12; // după câte luni de la ultima revizie semnalăm clientul
export const AVERTIZARE_ZILE = 30; // cu câte zile înainte de scadență începem să avertizăm
const FACUTE = ['semnata', 'facturata', 'incasata', 'finalizata'];
export const lucrareFacuta = (j) => FACUTE.includes(j.status);
export const REVIZIE_STARI = {
  depasita: { label: 'Revizie depășită', color: '#E5484D' },
  aproape: { label: 'Se apropie', color: '#F5C542' },
  ok: { label: 'La zi', color: '#4CC38A' },
  fara: { label: 'Fără revizie', color: '#8A94A0' },
};
export function stareRevizie(ultima) {
  if (!ultima) return { cod: 'fara', zile: null, scadenta: null };
  const sc = new Date(ultima);
  sc.setMonth(sc.getMonth() + REVIZIE_LUNI);
  const zile = Math.ceil((sc.getTime() - Date.now()) / 86400000);
  return { cod: zile < 0 ? 'depasita' : zile <= AVERTIZARE_ZILE ? 'aproape' : 'ok', zile, scadenta: sc.toISOString() };
}
export const duratRo = (zile) => {
  const z = Math.abs(zile);
  if (z < 45) return z + (z === 1 ? ' zi' : ' zile');
  const luni = Math.round(z / 30.4);
  return luni + (luni === 1 ? ' lună' : ' luni');
};
export const acum = (iso) => {
  if (!iso) return '-';
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'chiar acum';
  if (m < 60) return `acum ${m} min`;
  if (m < 1440) return `acum ${Math.round(m / 60)} h`;
  return `acum ${Math.round(m / 1440)} zile`;
};
export const whatsappCatre = (telefon, text) => {
  const c = String(telefon || '').replace(/\D/g, '');
  const nr = c.startsWith('0') ? '40' + c.slice(1) : c;
  return nr ? `https://wa.me/${nr}?text=${encodeURIComponent(text)}` : whatsapp(text);
};
