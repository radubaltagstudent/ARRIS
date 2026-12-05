// Potrivire LOCALĂ (fără internet) între textul dictat și lista de prețuri.
// Folosită ca rezervă când nu există semnal sau când AI-ul nu răspunde.
// Toate liniile rezultate sunt marcate „incert” (tehnicianul le verifică).
import { norm } from './util';

const NUMERE = { un: 1, o: 1, una: 1, doi: 2, doua: 2, trei: 3, patru: 4, cinci: 5, sase: 6, sapte: 7, opt: 8, zece: 10 };
const STOP = new Set(['de', 'la', 'si', 'cu', 'noi', 'noua', 'metri', 'metru', 'buc', 'bucati', 'bucata', 'un', 'o', 'am', 'pus']);

function stem(w) {
  let x = w;
  if (x.length > 5 && x.endsWith('ul')) x = x.slice(0, -2);
  if (x.length > 4 && /[aeiu]$/.test(x)) x = x.slice(0, -1);
  return x;
}
const tokens = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);

function numarDin(tok) {
  if (tok === undefined) return null;
  if (/^\d+([.,]\d+)?$/.test(tok)) return parseFloat(tok.replace(',', '.'));
  if (NUMERE[tok] !== undefined) return NUMERE[tok];
  return null;
}

export function potriveste(text, items) {
  const rezultat = [];
  const toks = tokens(text);
  const stems = toks.map(stem);
  const folosit = new Array(toks.length).fill(false);

  // 1) manoperă pe oră: „două ore”, „o oră și jumătate”, „jumătate de oră”
  const manoperaOra = items.filter((i) => i.tip === 'manopera' && i.unitate === 'ora');
  const urgent = /urgent/.test(norm(text));
  const itemOra = manoperaOra.find((i) => (urgent ? /urgent/.test(norm(i.denumire)) : !/urgent/.test(norm(i.denumire)))) || manoperaOra[0];
  let ore = null;
  for (let k = 0; k < toks.length; k++) {
    if (toks[k] === 'ore' || toks[k] === 'ora') {
      const prev = numarDin(toks[k - 1]);
      let h = prev;
      if (h === null && toks[k - 1] === 'jumatate') h = 0.5;
      if (h === null && toks[k - 1] === 'vreo') h = 1;
      if (h !== null) {
        if (toks[k + 1] === 'si' && toks[k + 2] === 'jumatate') h += 0.5;
        ore = (ore || 0) + h;
        folosit[k] = true;
        if (k > 0) folosit[k - 1] = true;
      }
    }
  }
  if (itemOra && ore) rezultat.push({ item: itemOra, cantitate: ore });
  else if (itemOra && /manoper/.test(norm(text))) rezultat.push({ item: itemOra, cantitate: 1 });

  // 2) piese și lucrări: cele mai lungi expresii întâi
  const candidati = [];
  for (const item of items) {
    if (item.tip === 'manopera' && item.unitate === 'ora') continue;
    const fraze = [item.denumire, ...(item.sinonime || '').split(',')];
    for (const f of fraze) {
      const toate = tokens(f);
      const t = toate.map(stem);
      if (t.length) candidati.push({ item, t });
      // varianta fără mărimi (ex.: „Robinet cu sferă 1/2” -> „robinet cu sfera”): potrivire mai slabă, liniile sunt oricum „incert”
      const fara = toate.filter((w) => !/^\d/.test(w) && !['mm', 'l', 'bar', 'cm', 'm', 'litri', 'litru'].includes(w)).map(stem);
      if (fara.length >= 2 && fara.length < t.length) candidati.push({ item, t: fara });
    }
  }
  candidati.sort((a, b) => b.t.length - a.t.length);
  const gasite = new Map();
  for (const c of candidati) {
    if (gasite.has(c.item.id)) continue;
    for (let s = 0; s + c.t.length <= stems.length; s++) {
      let ok = true;
      for (let k = 0; k < c.t.length; k++) if (stems[s + k] !== c.t[k] || folosit[s + k]) { ok = false; break; }
      if (!ok) continue;
      for (let k = 0; k < c.t.length; k++) folosit[s + k] = true;
      // cantitatea: un număr în cele 4 cuvinte dinaintea expresiei
      let cant = 1;
      for (let b = s - 1; b >= Math.max(0, s - 4); b--) {
        const v = numarDin(toks[b]);
        if (v !== null) { cant = v; break; }
        if (!STOP.has(toks[b])) break;
      }
      gasite.set(c.item.id, { item: c.item, cantitate: cant });
      break;
    }
  }
  gasite.forEach((v) => rezultat.push(v));

  return rezultat.map((r) => ({
    price_item_id: r.item.id,
    denumire: r.item.denumire,
    cantitate: r.cantitate,
    pret: r.item.pret,
    tva: r.item.tva,
    sursa: 'dictare',
    incert: 1,
  }));
}
