import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '../supabase';
import { Icon, PageHead, Empty } from '../components/ui';

const GOL = { denumire: '', tip: 'piesa', unitate: 'buc', pret: '', tva: 21, sinonime: '' };
const TIPURI = ['piesa', 'manopera', 'deplasare'];
const UNITATI = ['buc', 'm', 'ora', 'lucrare', 'deplasare'];

export default function Preturi() {
  const { profile } = useOutletContext();
  const [items, setItems] = useState([]);
  const [nou, setNou] = useState(GOL);
  const [csv, setCsv] = useState('');
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');

  async function incarca() {
    const { data } = await supabase.from('price_items').select('*').order('denumire');
    setItems(data || []);
  }
  useEffect(() => { incarca(); }, []);

  async function adauga() {
    setErr('');
    if (!nou.denumire.trim() || nou.pret === '') return setErr('Completează denumirea și prețul.');
    const { error } = await supabase.from('price_items').insert({ ...nou, pret: Number(nou.pret), tva: Number(nou.tva), company_id: profile.company_id });
    if (error) return setErr(error.message);
    setNou(GOL);
    incarca();
  }
  async function schimba(id, camp, valoare) {
    const { error } = await supabase.from('price_items').update({ [camp]: camp === 'pret' || camp === 'tva' ? Number(valoare) : valoare }).eq('id', id);
    if (error) setErr(error.message);
    else incarca();
  }
  async function sterge(id) {
    if (!window.confirm('Ștergi articolul? Liniile de deviz deja făcute rămân, dar nu mai sunt legate de listă.')) return;
    const { error } = await supabase.from('price_items').delete().eq('id', id);
    if (error) setErr(error.message);
    else incarca();
  }

  // import: o linie per articol, separate prin „;”: denumire;tip;unitate;pret_fara_TVA;sinonime
  async function importa() {
    setErr('');
    setMsg('');
    const rows = [];
    for (const linie of csv.split('\n')) {
      const p = linie.split(';').map((x) => x.trim());
      if (p.length < 4 || !p[0] || p[0].toLowerCase() === 'denumire') continue;
      if (!TIPURI.includes(p[1]) || !UNITATI.includes(p[2]) || isNaN(Number(p[3].replace(',', '.')))) {
        return setErr(`Linie invalidă: „${linie}”. Tip: piesa/manopera/deplasare; unitate: buc/m/ora/lucrare/deplasare; preț cu punct.`);
      }
      rows.push({ company_id: profile.company_id, denumire: p[0], tip: p[1], unitate: p[2], pret: Number(p[3].replace(',', '.')), tva: 21, sinonime: p[4] || null });
    }
    if (rows.length === 0) return setErr('Nu am găsit linii de importat.');
    const { error } = await supabase.from('price_items').upsert(rows, { onConflict: 'company_id,denumire' });
    if (error) return setErr(error.message);
    setMsg(`${rows.length} articole importate.`);
    setCsv('');
    incarca();
  }

  const lista = items.filter((i) => !q || (i.denumire + ' ' + (i.sinonime || '')).toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHead title="Lista de prețuri" sub={`${items.length} articole, prețuri fără TVA. Modificările se salvează când ieși din câmp.`}>
        <label className="search"><Icon name="search" /><input aria-label="Caută articol" placeholder="Caută articol sau sinonim" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </PageHead>
      {err && <p className="notice bad" role="alert">{err}</p>}
      {msg && <p className="notice good" role="status">{msg}</p>}
      <section className="card form">
        <h3>Articol nou</h3>
        <div className="additem">
          <div><label>Denumire</label><input value={nou.denumire} onChange={(e) => setNou({ ...nou, denumire: e.target.value })} /></div>
          <div><label>Tip</label><select value={nou.tip} onChange={(e) => setNou({ ...nou, tip: e.target.value })}>{TIPURI.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><label>Unitate</label><select value={nou.unitate} onChange={(e) => setNou({ ...nou, unitate: e.target.value })}>{UNITATI.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><label>Preț fără TVA</label><input type="number" value={nou.pret} onChange={(e) => setNou({ ...nou, pret: e.target.value })} /></div>
          <div><label>Sinonime (cum îl spun instalatorii)</label><input value={nou.sinonime} onChange={(e) => setNou({ ...nou, sinonime: e.target.value })} /></div>
          <button onClick={adauga}><Icon name="plus" />Adaugă</button>
        </div>
      </section>
      {lista.length === 0 ? <Empty title={q ? 'Niciun articol găsit' : 'Lista e goală'}>{q ? 'Încearcă alt cuvânt.' : 'Adaugă un articol sau importă din Excel.'}</Empty> : (
        <div className="tablewrap">
          <table className="prices">
            <thead><tr><th>Denumire</th><th>Tip</th><th>Unitate</th><th>Preț fără TVA</th><th>TVA %</th><th>Sinonime (pentru AI)</th><th /></tr></thead>
            <tbody>
              {lista.map((a) => (
                <tr key={a.id}>
                  <td className="w-name"><input aria-label="Denumire" defaultValue={a.denumire} onBlur={(e) => e.target.value !== a.denumire && schimba(a.id, 'denumire', e.target.value)} /></td>
                  <td>{a.tip}</td>
                  <td>{a.unitate}</td>
                  <td className="w-num"><input aria-label="Preț fără TVA" type="number" defaultValue={a.pret} onBlur={(e) => Number(e.target.value) !== Number(a.pret) && schimba(a.id, 'pret', e.target.value)} /></td>
                  <td className="w-tva"><input aria-label="TVA" type="number" defaultValue={a.tva} onBlur={(e) => Number(e.target.value) !== Number(a.tva) && schimba(a.id, 'tva', e.target.value)} /></td>
                  <td className="w-syn"><input aria-label="Sinonime" defaultValue={a.sinonime || ''} onBlur={(e) => e.target.value !== (a.sinonime || '') && schimba(a.id, 'sinonime', e.target.value)} /></td>
                  <td><button className="icon del" aria-label={`Șterge ${a.denumire}`} title="Șterge" onClick={() => sterge(a.id)}><Icon name="trash" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <details className="card form">
        <summary>Import din Excel sau CSV</summary>
        <p className="muted">Lipește linii de forma <code>denumire;tip;unitate;pret;sinonime</code> (copiate din Excel, salvat ca „CSV cu delimitator punct și virgulă”).</p>
        <textarea rows={5} value={csv} onChange={(e) => setCsv(e.target.value)} placeholder="Robinet cu sferă 1/2;piesa;buc;35;vană cu sferă, vana" />
        <p><button className="ghost" onClick={importa}>Importă</button></p>
      </details>
    </div>
  );
}
