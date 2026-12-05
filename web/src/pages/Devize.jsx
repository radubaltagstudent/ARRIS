import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { TIPURI, fmtDT, money, lineTotal, linesTotal, linkClient, whatsapp, aprobaDeviz, inchideFaraFactura } from '../util';
import { Icon, Avatar, PageHead, Empty, Skeleton } from '../components/ui';

export default function Devize() {
  const [jobs, setJobs] = useState(null);
  const [gata, setGata] = useState(null);
  const [users, setUsers] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');

  async function incarca() {
    const { data } = await supabase.from('jobs').select('*, clients(nume, telefon), job_lines(*)').eq('status', 'semnata').order('finished_at', { ascending: false });
    setJobs(data || []);
  }
  useEffect(() => {
    incarca();
    supabase.from('users').select('id, nume').then(({ data }) => setUsers(data || []));
    const ch = supabase.channel('devize').on('postgres_changes', { event: '*', schema: 'public', table: 'jobs' }, incarca).subscribe();
    return () => supabase.removeChannel(ch);
  }, []);

  async function act(j, fn) {
    setBusy(j.id);
    setErr('');
    setGata(null);
    try {
      await fn();
      setGata(j);
      await incarca();
    } catch (e) {
      setErr(e.message || String(e));
    }
    setBusy('');
  }

  const numeTech = (id) => users.find((u) => u.id === id)?.nume || '-';

  return (
    <div className="narrow">
      <PageHead title="Devize de aprobat" sub="Lucrări semnate de client, care așteaptă verificarea ta." />
      {err && <p className="notice bad" role="alert">{err}</p>}
      {gata && (
        <div className="notice good" role="status">
          <span>{gata.necesita_factura ? 'Deviz aprobat' : 'Lucrare închisă'} pentru {gata.clients?.nume}.</span>
          <a href={whatsapp(`Raportul și devizul lucrării: ${linkClient(gata.id)}`)} target="_blank" rel="noreferrer">Trimite pe WhatsApp</a>
        </div>
      )}
      {!jobs ? <Skeleton rows={4} /> : jobs.length === 0 && (
        <Empty title="Nu ai devize de aprobat">Apar aici imediat ce un client semnează pe telefonul tehnicianului.</Empty>
      )}
      {(jobs || []).map((j) => {
        const linii = j.job_lines || [];
        return (
          <article className="card estimate" key={j.id}>
            <header>
              <div>
                <h2>{j.clients?.nume}</h2>
                <p>{j.descriere}</p>
              </div>
              <div className="total">
                <span>Total cu TVA</span>
                <b>{money(linesTotal(linii))}</b>
              </div>
            </header>
            <div className="meta">
              <span className="who"><Avatar nume={numeTech(j.technician_id)} />{numeTech(j.technician_id)}</span>
              <span>{TIPURI[j.tip_lucrare]}</span>
              <span>Terminat {fmtDT(j.finished_at)}</span>
            </div>
            {linii.length > 0 ? (
              <div className="tablewrap flat">
                <table>
                  <tbody>
                    {linii.map((l) => (
                      <tr key={l.id}>
                        <td>{l.denumire}{l.incert && <span className="badge flag" style={{ '--c': '#F5C542' }}>De verificat</span>}</td>
                        <td className="num muted">{l.cantitate} × {money(l.pret)}</td>
                        <td className="num">{money(lineTotal(l))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="muted">Fără linii de deviz.</p>}
            <div className="row actions">
              {j.necesita_factura ? (
                <button disabled={busy === j.id} onClick={() => act(j, () => aprobaDeviz(j, linii))}><Icon name="check" />Aprobă și trimite</button>
              ) : (
                <button disabled={busy === j.id} onClick={() => act(j, () => inchideFaraFactura(j))}><Icon name="check" />Închide fără factură</button>
              )}
              <Link className="btn ghost" to={`/lucrare/${j.id}`}>Vezi pozele și semnătura</Link>
              <a className="btn ghost" href={whatsapp(`Raportul și devizul lucrării: ${linkClient(j.id)}`)} target="_blank" rel="noreferrer"><Icon name="send" />Trimite pe WhatsApp</a>
            </div>
          </article>
        );
      })}
    </div>
  );
}
