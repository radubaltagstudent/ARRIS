import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../supabase';
import { STATUS, TIPURI, isLate, fmtDT, minutesBetween, money, lineTotal, linesTotal, linkClient, whatsapp, aprobaDeviz, inchideFaraFactura, marcheazaIncasat } from '../util';
import { Icon, Avatar, StatusBadge, Skeleton, Lightbox } from '../components/ui';

export default function LucrareDetaliu() {
  const { id } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [poza, setPoza] = useState(null);
  const [echipa, setEchipa] = useState([]);

  async function incarca() {
    const { data: job } = await supabase.from('jobs').select('*, clients(nume, telefon, adresa)').eq('id', id).single();
    if (!job) return;
    const { data: tech } = await supabase.from('users').select('nume').eq('id', job.technician_id).maybeSingle();
    const { data: poze } = await supabase.from('job_photos').select('*').eq('job_id', id).order('created_at');
    const { data: linii } = await supabase.from('job_lines').select('*').eq('job_id', id);
    const { data: semn } = await supabase.from('signatures').select('*').eq('job_id', id).maybeSingle();
    const { data: inv } = await supabase.from('invoices').select('*').eq('job_id', id).maybeSingle();
    setD({ job, tech: tech?.nume, poze: poze || [], linii: linii || [], semn, inv });
  }
  useEffect(() => {
    supabase.from('users').select('id, nume').eq('rol', 'technician').order('nume').then(({ data }) => setEchipa(data || []));
    incarca();
    const ch = supabase.channel('job-' + id).on('postgres_changes', { event: '*', schema: 'public', table: 'jobs', filter: `id=eq.${id}` }, incarca).subscribe();
    return () => supabase.removeChannel(ch);
  }, [id]);

  async function schimbaTehnician(tid) {
    setErr('');
    const { error } = await supabase.from('jobs').update({ technician_id: tid }).eq('id', id);
    if (error) setErr('Nu am putut schimba tehnicianul: ' + error.message);
    else incarca();
  }

  async function act(fn) {
    setBusy(true);
    setErr('');
    try {
      await fn();
      await incarca();
    } catch (e) {
      setErr(e.message || String(e));
    }
    setBusy(false);
  }

  if (!d) return <Skeleton rows={6} />;
  const { job, tech, poze, linii, semn, inv } = d;
  const minute = minutesBetween(job.started_at, job.finished_at);
  const faraFactura = job.status === 'finalizata' || !job.necesita_factura;
  const pasi = ['programata', 'in_lucru', 'semnata', ...(faraFactura ? ['finalizata'] : ['facturata', 'incasata'])];
  const acum = pasi.indexOf(job.status);
  const cand = { programata: job.programat_la, in_lucru: job.started_at, semnata: semn?.semnat_la || job.finished_at, facturata: inv?.created_at };
  const gata = ['incasata', 'finalizata'].includes(job.status);
  const total = money(linesTotal(linii));
  const urmeaza = {
    programata: isLate(job) ? 'Lucrarea trebuia să fi început.' : 'Așteaptă ca tehnicianul să înceapă lucrarea.',
    in_lucru: 'Tehnicianul lucrează. Devizul apare după semnătura clientului.',
    semnata: job.necesita_factura ? 'Clientul a semnat. Verifică devizul și aprobă-l.' : 'Clientul a semnat. Verifică dovezile și închide lucrarea.',
    facturata: `Așteaptă plata de ${total}.`,
    incasata: 'Banii au fost încasați.',
    finalizata: 'Lucrare închisă fără factură.',
  }[job.status];
  const areRaport = ['semnata', 'facturata', 'incasata', 'finalizata'].includes(job.status);

  return (
    <div>
      <Link className="back" to="/lucrari"><Icon name="back" size={16} />Toate lucrările</Link>
      <header className="pagehead">
        <div>
          <h1>{job.clients?.nume}</h1>
          <p>{job.descriere}</p>
        </div>
        <StatusBadge status={job.status} />
      </header>

      <section className="card flow">
        <ol className="steps">
          {pasi.map((p, i) => (
            <li key={p} className={i < acum || (i === acum && gata) ? 'done' : i === acum ? 'now' : ''} style={{ '--c': STATUS[p].color }} aria-current={i === acum ? 'step' : undefined}>
              <i />
              <b>{STATUS[p].label}</b>
              <span>{i <= acum && cand[p] ? fmtDT(cand[p]) : p === 'programata' ? fmtDT(job.programat_la) : '\u00a0'}</span>
            </li>
          ))}
        </ol>
        <div className="next">
          <p>{urmeaza}</p>
          <div className="row">
            {areRaport && (
              <>
                <a className="btn ghost" href={linkClient(job.id)} target="_blank" rel="noreferrer"><Icon name="file" />Raportul clientului</a>
                <a className="btn ghost" href={whatsapp(`Raportul și devizul lucrării: ${linkClient(job.id)}`)} target="_blank" rel="noreferrer"><Icon name="send" />Trimite pe WhatsApp</a>
              </>
            )}
            {job.status === 'semnata' && job.necesita_factura && <button disabled={busy} onClick={() => act(() => aprobaDeviz(job, linii))}><Icon name="check" />Aprobă și trimite</button>}
            {job.status === 'semnata' && !job.necesita_factura && <button disabled={busy} onClick={() => act(() => inchideFaraFactura(job))}><Icon name="check" />Închide fără factură</button>}
            {job.status === 'facturata' && <button disabled={busy} onClick={() => act(() => marcheazaIncasat(job.id))}><Icon name="money" />Marchează încasat</button>}
          </div>
        </div>
        {err && <p className="notice bad" role="alert">{err}</p>}
      </section>

      <div className="detail">
        <div>
          <section className="card">
            <h3>Poze</h3>
            <div className="gallery">
              {['inainte', 'dupa'].map((t) => {
                const lot = poze.filter((p) => p.tip === t);
                return (
                  <div key={t}>
                    <h4>{t === 'inainte' ? 'Înainte' : 'După'}</h4>
                    {lot.length === 0 && <div className="nophoto">Nicio poză trimisă încă</div>}
                    <div className="shots">
                      {lot.map((p) => <button key={p.id} onClick={() => setPoza(p.url)} aria-label="Mărește poza"><img src={p.url} alt={t === 'inainte' ? 'Înainte' : 'După'} /></button>)}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card">
            <h3>Deviz {inv && <span className="muted">document {inv.numar}</span>}</h3>
            {job.dictare_text && <blockquote>„{job.dictare_text}”</blockquote>}
            <div className="tablewrap flat">
              <table>
                <thead><tr><th>Articol</th><th className="num">Cant.</th><th className="num">Preț</th><th className="num">TVA</th><th className="num">Total</th><th>Sursă</th></tr></thead>
                <tbody>
                  {linii.map((l) => (
                    <tr key={l.id}>
                      <td>{l.denumire}{l.incert && <span className="badge flag" style={{ '--c': '#F5C542' }}>De verificat</span>}</td>
                      <td className="num">{l.cantitate}</td><td className="num">{money(l.pret)}</td><td className="num">{l.tva}%</td>
                      <td className="num">{money(lineTotal(l))}</td><td className="muted">{l.sursa}</td>
                    </tr>
                  ))}
                  {linii.length === 0 && <tr><td colSpan="6" className="muted">Fără linii de deviz.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="sum"><span>Total cu TVA</span><b>{total}</b></div>
            <p className="muted">Devizul este un document de lucru. Factura fiscală (SmartBill, Oblio, e-Factura) este pasul următor.</p>
          </section>

          {job.observatii && <section className="card"><h3>Observații de la tehnician</h3><p>{job.observatii}</p></section>}
        </div>

        <aside>
          <section className="card">
            <h3>Detalii</h3>
            <div className="member"><Avatar nume={tech} /><div><b>{tech || '-'}</b><span>Tehnician</span></div></div>
            {job.status === 'programata' && echipa.length > 1 && (
              <label>Schimbă tehnicianul
                <select value={job.technician_id || ''} onChange={(e) => schimbaTehnician(e.target.value)}>
                  {echipa.map((u) => <option key={u.id} value={u.id}>{u.nume}</option>)}
                </select>
              </label>
            )}
            <dl>
              <dt>Adresa</dt><dd>{job.adresa || '-'}</dd>
              <dt>Telefon client</dt><dd>{job.clients?.telefon ? <a href={`tel:${job.clients.telefon}`}>{job.clients.telefon}</a> : '-'}</dd>
              <dt>Tip lucrare</dt><dd>{TIPURI[job.tip_lucrare]}</dd>
              <dt>Programat</dt><dd>{fmtDT(job.programat_la)}</dd>
              <dt>Început</dt><dd>{fmtDT(job.started_at)}</dd>
              <dt>Terminat</dt><dd>{fmtDT(job.finished_at)}</dd>
              {minute != null && <><dt>Timp la adresă</dt><dd>{minute} min</dd></>}
              {job.arrival_dist_m != null && <><dt>La sosire</dt><dd className={job.in_afara_zonei ? 'warn' : 'ok'}>{job.arrival_dist_m} m de adresă, {job.in_afara_zonei ? 'în afara zonei' : 'în zonă'}</dd></>}
              {!job.necesita_factura && <><dt>Factură</dt><dd>Nu necesită</dd></>}
            </dl>
          </section>

          <section className="card">
            <h3>Semnătura clientului</h3>
            {semn ? <><div className="sig"><img alt="semnătură" src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(semn.svg)} /></div><p className="muted">Semnat la {fmtDT(semn.semnat_la)}</p></> : <p className="muted">Nesemnată încă.</p>}
          </section>
        </aside>
      </div>
      {poza && <Lightbox url={poza} onClose={() => setPoza(null)} />}
    </div>
  );
}
