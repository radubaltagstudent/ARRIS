import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import { money, linesTotal, daysSince, fmtD, linkClient, whatsapp, marcheazaIncasat } from '../util';
import { Icon, PageHead, Empty, Skeleton } from '../components/ui';

export default function Neincasate() {
  const [date, setJobs] = useState(null);
  const jobs = date || [];
  const [busy, setBusy] = useState('');
  const navigate = useNavigate();
  const [err, setErr] = useState('');

  async function incarca() {
    const { data } = await supabase.from('jobs').select('*, clients(nume, telefon), job_lines(*), invoices(*)').eq('status', 'facturata');
    setJobs((data || []).map((j) => ({ ...j, inv: Array.isArray(j.invoices) ? j.invoices[0] : j.invoices })));
  }
  useEffect(() => { incarca(); }, []);

  const total = (j) => (j.inv ? Number(j.inv.total) : linesTotal(j.job_lines));
  const suma = jobs.reduce((s, j) => s + total(j), 0);
  const sorted = [...jobs].sort((a, b) => daysSince(b.inv?.created_at) - daysSince(a.inv?.created_at));

  async function incasat(j) {
    setErr('');
    setBusy(j.id);
    try {
      await marcheazaIncasat(j.id);
      await incarca();
    } catch (e) {
      setErr(e.message || String(e));
    }
    setBusy('');
  }

  const varste = [
    { text: 'Până la 7 zile', c: '#8A94A0', test: (z) => z <= 7 },
    { text: '8 până la 14 zile', c: '#F5C542', test: (z) => z > 7 && z <= 14 },
    { text: 'Peste 14 zile', c: '#E5484D', test: (z) => z > 14 },
  ].map((v) => ({ ...v, suma: jobs.filter((j) => v.test(daysSince(j.inv?.created_at))).reduce((s, j) => s + total(j), 0) }));
  const culoare = (z) => varste.find((v) => v.test(z)).c;

  return (
    <div>
      <PageHead title="Sume neîncasate" sub="Cele mai vechi sunt primele." />
      {err && <p className="notice bad" role="alert">{err}</p>}
      {!date ? <Skeleton rows={4} /> : sorted.length === 0 ? (
        <Empty title="Toți banii sunt încasați">Aici apar devizele aprobate care nu au fost încă plătite.</Empty>
      ) : (
        <>
          <section className="card owed">
            <div>
              <span className="muted">Total de încasat</span>
              <b>{money(suma)}</b>
              <span className="muted">{jobs.length === 1 ? '1 lucrare facturată' : `${jobs.length} lucrări facturate`}</span>
            </div>
            <div>
              <div className="agebar" aria-hidden="true">
                {varste.map((v) => v.suma > 0 && <i key={v.text} style={{ flexGrow: v.suma, background: v.c }} />)}
              </div>
              <div className="ages">
                {varste.map((v) => <div key={v.text}><span><i className="dot" style={{ background: v.c }} />{v.text}</span><b>{money(v.suma)}</b></div>)}
              </div>
            </div>
          </section>
          <div className="tablewrap">
            <table className="clickable">
              <thead><tr><th>Client și lucrare</th><th>Document</th><th>Emis</th><th>Vechime</th><th className="num">Total</th><th /></tr></thead>
              <tbody>
                {sorted.map((j) => {
                  const zile = daysSince(j.inv?.created_at);
                  return (
                    <tr key={j.id} onClick={() => navigate(`/lucrare/${j.id}`)}>
                      <td><Link className="title" to={`/lucrare/${j.id}`} onClick={(e) => e.stopPropagation()}>{j.clients?.nume}</Link><span className="sub">{j.descriere}</span></td>
                      <td className="nowrap">{j.inv?.numar || '-'}</td>
                      <td>{fmtD(j.inv?.created_at)}</td>
                      <td><span className="badge" style={{ '--c': culoare(zile) }}>{zile === 0 ? 'azi' : zile === 1 ? 'o zi' : zile % 100 >= 20 || (zile >= 100 && zile % 100 === 0) ? `${zile} de zile` : `${zile} zile`}</span></td>
                      <td className="num money">{money(total(j))}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="row end">
                          <a className="btn ghost small" target="_blank" rel="noreferrer"
                            href={whatsapp(`Bună ziua! Vă reamintim plata pentru lucrarea „${j.descriere}” (${money(total(j))}). Raport și deviz: ${linkClient(j.id)}`)}>
                            <Icon name="send" size={15} />Memento WhatsApp
                          </a>
                          <button className="small" disabled={busy === j.id} onClick={() => incasat(j)}>Marchează încasat</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
