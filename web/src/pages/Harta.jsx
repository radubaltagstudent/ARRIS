import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import MapView, { esteLive } from '../components/MapView';
import { Icon, Avatar, StatusBadge, PageHead } from '../components/ui';
import { STATUS, fmtDT, isLate, money, linesTotal } from '../util';

export default function Harta() {
  const [jobs, setJobs] = useState([]);
  const [users, setUsers] = useState([]);
  const [pos, setPos] = useState({});
  const [sel, setSel] = useState(null);
  const [gata, setGata] = useState(false);

  async function incarcaJobs() {
    const { data } = await supabase.from('jobs').select('*, clients(nume, telefon), job_lines(cantitate, pret, tva), invoices(total)').order('programat_la', { ascending: false }).limit(300);
    setJobs(data || []);
    setGata(true);
  }

  useEffect(() => {
    incarcaJobs();
    (async () => {
      const { data: u } = await supabase.from('users').select('id, nume, rol').eq('rol', 'technician');
      setUsers(u || []);
      const { data: l } = await supabase.from('locations').select('technician_id, lat, lng, created_at').order('created_at', { ascending: false }).limit(300);
      const p = {};
      (l || []).forEach((r) => {
        if (!p[r.technician_id]) p[r.technician_id] = { lat: r.lat, lng: r.lng, ts: r.created_at };
      });
      setPos(p);
    })();
    const ch = supabase
      .channel('harta')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'locations' }, (m) => {
        setPos((prev) => ({ ...prev, [m.new.technician_id]: { lat: m.new.lat, lng: m.new.lng, ts: m.new.created_at } }));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'jobs' }, () => incarcaJobs())
      .subscribe();
    const t = setInterval(incarcaJobs, 60000);
    return () => {
      clearInterval(t);
      supabase.removeChannel(ch);
    };
  }, []);

  const techs = useMemo(
    () => users.filter((u) => pos[u.id]).map((u) => ({ id: u.id, nume: u.nume, ...pos[u.id] })),
    [users, pos]
  );
  const nume = (id) => users.find((u) => u.id === id)?.nume || '-';
  const azi = new Date().toDateString();
  const deAzi = jobs.filter((j) => j.programat_la && new Date(j.programat_la).toDateString() === azi);
  const intarziate = jobs.filter(isLate);
  const inLucru = jobs.filter((j) => j.status === 'in_lucru');
  const deAprobat = jobs.filter((j) => j.status === 'semnata');
  const afara = jobs.filter((j) => j.in_afara_zonei && ['in_lucru', 'semnata'].includes(j.status));

  const totalJob = (j) => {
    const inv = Array.isArray(j.invoices) ? j.invoices[0] : j.invoices;
    return inv ? Number(inv.total) : linesTotal(j.job_lines);
  };
  const cu = (st) => jobs.filter((j) => j.status === st);
  const programate = cu('programata');
  const neincasate = cu('facturata');
  const incasate = cu('incasata');
  const inchise = cu('finalizata').length;
  const suma = (l) => l.reduce((s, j) => s + totalJob(j), 0);
  const lucrari = (n) => (n === 1 ? '1 lucrare' : `${n} lucrări`);

  // conducta: drumul unei lucrări, de la programare până la bani
  const etape = [
    { st: 'programata', titlu: 'Programate', n: programate.length, val: programate.length, sub: `${programate.filter((j) => deAzi.includes(j)).length} pentru azi`, to: '/lucrari?stare=programata',
      alerta: intarziate.length > 0 && { text: intarziate.length === 1 ? '1 întârziată' : `${intarziate.length} întârziate`, to: '/lucrari?stare=intarziate' } },
    { st: 'in_lucru', titlu: 'În lucru', n: inLucru.length, val: inLucru.length, sub: 'tehnicieni la client', to: '/lucrari?stare=in_lucru' },
    { st: 'semnata', titlu: 'De aprobat', n: deAprobat.length, val: deAprobat.length, sub: 'semnate de client', to: '/devize' },
    { st: 'facturata', titlu: 'Bani de încasat', n: neincasate.length, val: money(suma(neincasate)), sub: lucrari(neincasate.length), to: '/neincasate', mare: true },
    { st: 'incasata', titlu: 'Încasați', n: incasate.length, val: money(suma(incasate)), sub: lucrari(incasate.length) + (inchise ? `, plus ${inchise} fără factură` : ''), to: '/lucrari?stare=incasata', mare: true },
  ];
  const data = new Date().toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' });
  const lucrareaLui = (id) => inLucru.find((j) => j.technician_id === id);

  return (
    <div>
      <PageHead title="Hartă" sub={data.charAt(0).toUpperCase() + data.slice(1)} />

      <ol className={'pipe' + (gata ? ' ready' : '')}>
        {etape.map((e, i) => (
          <li key={e.st} className={(e.mare ? 'mare ' : '') + (e.n ? 'plin' : '')} style={{ '--c': STATUS[e.st].color, '--i': i }}>
            <Link to={e.to}>
              <span>{e.titlu}</span>
              <b>{gata ? e.val : '–'}</b>
              <small>{e.sub}</small>
            </Link>
            {e.alerta && <Link className="alerta" to={e.alerta.to}><Icon name="alert" size={14} />{e.alerta.text}</Link>}
          </li>
        ))}
      </ol>

      <div className="home">
        <div>
          <div className="mapwrap">
            <MapView jobs={jobs} techs={techs} onPick={setSel} height="max(400px, calc(100vh - 366px))" />
            {sel && (
              <div className="mapcard">
                <button className="icon close" aria-label="Închide" onClick={() => setSel(null)}><Icon name="close" /></button>
                <StatusBadge status={sel.status} />
                <h3>{sel.clients?.nume}</h3>
                <p>{sel.descriere}</p>
                <dl>
                  <dt>Adresa</dt><dd>{sel.adresa || '-'}</dd>
                  <dt>Tehnician</dt><dd>{nume(sel.technician_id)}</dd>
                  <dt>Programat</dt><dd>{fmtDT(sel.programat_la)}</dd>
                </dl>
                <Link className="btn" to={`/lucrare/${sel.id}`}>Deschide lucrarea</Link>
              </div>
            )}
          </div>
          <div className="legend">
            {Object.entries(STATUS).map(([k, v]) => (
              <span key={k}><i className="dot" style={{ background: v.color }} />{v.label}</span>
            ))}
            <span><i className="dot square" />Tehnician</span>
          </div>
        </div>

        <aside>
          {intarziate.length > 0 && (
            <section className="card urgent">
              <h3>Neîncepute la timp</h3>
              {intarziate.map((j) => (
                <Link className="item" key={j.id} to={`/lucrare/${j.id}`}>
                  <b>{j.clients?.nume}</b>
                  <span>{nume(j.technician_id)}, trebuia la {fmtDT(j.programat_la)}</span>
                </Link>
              ))}
            </section>
          )}
          <section className="card">
            <h3>În lucru acum</h3>
            {inLucru.length === 0 && <p className="muted">Nicio lucrare activă.</p>}
            {inLucru.map((j) => (
              <Link className="item" key={j.id} to={`/lucrare/${j.id}`}>
                <b>{j.clients?.nume}</b>
                <span>{nume(j.technician_id)}, început {fmtDT(j.started_at)}</span>
              </Link>
            ))}
          </section>
          <section className="card">
            <h3>Echipa pe teren</h3>
            {users.length === 0 && <p className="muted">Niciun tehnician.</p>}
            {users.map((u) => (
              <div className="member" key={u.id}>
                <Avatar nume={u.nume} />
                <div>
                  <b>{u.nume}</b>
                  <span>{lucrareaLui(u.id)?.clients?.nume || 'Fără lucrare activă'}</span>
                </div>
                <small className={esteLive(pos[u.id]?.ts) ? 'live' : ''}>
                  {!pos[u.id] ? 'fără poziție' : esteLive(pos[u.id].ts) ? 'live' : `văzut ${fmtDT(pos[u.id].ts)}`}
                </small>
              </div>
            ))}
          </section>
          {afara.length > 0 && (
            <section className="card">
              <h3>Prezență în afara zonei</h3>
              {afara.map((j) => (
                <Link className="item" key={j.id} to={`/lucrare/${j.id}`}>
                  <b>{j.clients?.nume}</b>
                  <span>{j.arrival_dist_m} m de adresă la sosire</span>
                </Link>
              ))}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
