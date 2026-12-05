import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../supabase';
import { STATUS, TIPURI, fmtDT, minutesBetween, money, lineTotal, linesTotal } from '../util';
import { APP_NAME } from '../config';
import logoFull from '../assets/logo-full.png';
import logoDark from '../assets/logo-full-dark.png';

// Pagina publică a clientului: se deschide din link, fără cont. Date doar prin funcția raport_public.
export default function Raport() {
  const { id } = useParams();
  const [r, setR] = useState(undefined);
  const [err, setErr] = useState('');

  async function incarca() {
    const { data, error } = await supabase.rpc('raport_public', { p_job: id });
    if (error) setErr(error.message);
    setR(data || null);
  }
  useEffect(() => { incarca(); }, [id]);

  async function plata() {
    const { error } = await supabase.rpc('plata_demo', { p_job: id });
    if (error) setErr(error.message);
    incarca();
  }

  if (r === undefined) return <div className="report">Se încarcă…</div>;
  if (!r) return <div className="report"><h2>Raport indisponibil</h2><p className="muted">{err || 'Linkul nu este valid.'}</p></div>;

  const { job, firma, client, tehnician, linii, poze, semnatura, factura } = r;
  const aprobat = ['facturata', 'incasata'].includes(job.status);
  const minute = minutesBetween(job.started_at, job.finished_at);

  return (
    <div className="report">
      <div className="rhead"><img className="wordmark screen" src={logoFull} alt={APP_NAME} /><img className="wordmark print" src={logoDark} alt={APP_NAME} /><div><b>{firma}</b><span className="muted">prin {APP_NAME}</span></div></div>
      <h1>Raport de lucrare</h1>
      <div className="card">
        <b>{client?.nume}</b><br />{job.adresa}<br />
        {job.descriere}<br />
        <span className="muted">
          {TIPURI[job.tip_lucrare]} • tehnician {tehnician || '-'} • {fmtDT(job.started_at)}
          {minute != null ? ` • ${minute} min la adresă` : ''}
        </span><br />
        <span className="badge" style={{ '--c': STATUS[job.status]?.color, marginTop: 6 }}>{STATUS[job.status]?.label}</span>
      </div>

      {(poze || []).length > 0 && (
        <div className="card photos">
          {['inainte', 'dupa'].map((t) => (poze.some((p) => p.tip === t) ? (
            <div key={t}><h3>{t === 'inainte' ? 'Înainte' : 'După'}</h3>
              {poze.filter((p) => p.tip === t).map((p) => <img key={p.id} src={p.url} alt={t} />)}</div>
          ) : null))}
        </div>
      )}

      {(linii || []).length > 0 && (
        <div className="card">
          <h3>Deviz</h3>
          <table>
            <tbody>
              {linii.map((l) => (
                <tr key={l.id}><td>{l.denumire}</td><td>{l.cantitate} × {money(l.pret)}</td><td style={{ textAlign: 'right' }}>{money(lineTotal(l))}</td></tr>
              ))}
            </tbody>
          </table>
          <h3>Total cu TVA: {money(linesTotal(linii))}</h3>
          {!aprobat && job.necesita_factura && <p className="muted">Devizul așteaptă aprobarea firmei.</p>}
          {factura && <p className="muted">Document {factura.numar}. Acesta este un deviz, nu o factură fiscală.</p>}
        </div>
      )}

      {semnatura && (
        <div className="card">
          <p className="muted">Semnătura clientului ({fmtDT(semnatura.semnat_la)})</p>
          <div className="sig"><img alt="semnătură" style={{ width: 260 }} src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(semnatura.svg)} /></div>
        </div>
      )}

      <div className="noprint">
        {job.status === 'facturata' && <p><button className="accent" onClick={plata}>Plătește online (demo)</button><br /><span className="muted">Buton demonstrativ: nu efectuează o plată reală.</span></p>}
        {job.status === 'incasata' && <p className="ok">Plătit. Mulțumim!</p>}
        <p><button className="ghost" onClick={() => window.print()}>Salvează ca PDF / Tipărește</button></p>
      </div>
    </div>
  );
}
