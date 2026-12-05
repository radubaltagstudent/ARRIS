import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { REVIZIE_LUNI, REVIZIE_STARI, stareRevizie, lucrareFacuta, fmtD, duratRo, whatsappCatre } from '../util';
import { Icon, PageHead, Empty, Skeleton } from '../components/ui';

export default function Clienti() {
  const [rows, setRows] = useState(null);
  const [filtru, setFiltru] = useState('toate');
  const [q, setQ] = useState('');

  useEffect(() => {
    Promise.all([
      supabase.from('clients').select('*').order('nume'),
      supabase.from('jobs').select('id, client_id, tip_lucrare, status, finished_at, programat_la'),
    ]).then(([c, j]) => {
      const jobs = j.data || [];
      setRows(
        (c.data || []).map((cl) => {
          const ale = jobs.filter((x) => x.client_id === cl.id);
          const revizii = ale
            .filter((x) => x.tip_lucrare === 'revizie' && lucrareFacuta(x))
            .map((x) => x.finished_at || x.programat_la)
            .filter(Boolean)
            .sort();
          const ultima = revizii.length ? revizii[revizii.length - 1] : null;
          return { ...cl, nrLucrari: ale.length, ultima, st: stareRevizie(ultima) };
        })
      );
    });
  }, []);

  const ordine = { depasita: 0, aproape: 1, fara: 2, ok: 3 };
  const baza = (rows || []).filter((r) => !q || (r.nume + ' ' + (r.adresa || '')).toLowerCase().includes(q.toLowerCase()));
  const lista = baza
    .filter((r) => filtru === 'toate' || r.st.cod === filtru)
    .sort((a, b) => ordine[a.st.cod] - ordine[b.st.cod] || (a.st.zile ?? 0) - (b.st.zile ?? 0));
  const filtre = [['toate', 'Toți'], ...Object.entries(REVIZIE_STARI).map(([k, v]) => [k, v.label, v.color])];

  const mesaj = (r) =>
    `Bună ziua, ${r.nume}! Au trecut ${REVIZIE_LUNI} luni de la ultima revizie a centralei. Vă propunem o programare pentru revizia anuală. Când vă este convenabil?`;

  return (
    <div>
      <PageHead title="Clienți" sub={`Ultima revizie făcută la fiecare client. Semnalăm după ${REVIZIE_LUNI} luni.`} />
      <div className="chips" role="group" aria-label="Filtrează după revizie">
        {filtre.map(([k, text, c]) => (
          <button key={k} className={'chip' + (filtru === k ? ' on' : '')} aria-pressed={filtru === k} onClick={() => setFiltru(k)}>
            {c && <i className="dot" style={{ background: c }} />}{text}
            <em>{baza.filter((r) => k === 'toate' || r.st.cod === k).length}</em>
          </button>
        ))}
      </div>
      <div className="toolbar">
        <label className="search"><Icon name="search" /><input aria-label="Caută client" placeholder="Caută client sau adresă" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      {!rows ? <Skeleton rows={5} /> : lista.length === 0 ? (
        <Empty title="Niciun client pentru filtrul ales"><button className="ghost" onClick={() => { setFiltru('toate'); setQ(''); }}>Șterge filtrele</button></Empty>
      ) : (
        <div className="tablewrap">
          <table>
            <thead><tr><th>Client</th><th>Ultima revizie</th><th>Stare</th><th>Lucrări</th><th /></tr></thead>
            <tbody>
              {lista.map((r) => {
                const s = REVIZIE_STARI[r.st.cod];
                return (
                  <tr key={r.id}>
                    <td><span className="title">{r.nume}</span><span className="sub">{r.adresa || '-'}{r.telefon ? ' · ' + r.telefon : ''}</span></td>
                    <td className="nowrap">{r.ultima ? fmtD(r.ultima) : '-'}</td>
                    <td>
                      <span className="badge" style={{ '--c': s.color }}>{s.label}</span>
                      {r.st.zile != null && <span className="sub">{r.st.zile < 0 ? `de ${duratRo(r.st.zile)}` : `peste ${duratRo(r.st.zile)}`}</span>}
                    </td>
                    <td>{r.nrLucrari}</td>
                    <td className="nowrap">
                      {(r.st.cod === 'depasita' || r.st.cod === 'aproape') && (
                        <a className="ghost" href={whatsappCatre(r.telefon, mesaj(r))} target="_blank" rel="noreferrer">Reamintește</a>
                      )}{' '}
                      <Link className="btn" to={`/lucrare-noua?client=${r.id}&tip=revizie`}>Programează revizie</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
