import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../supabase';
import { STATUS, TIPURI, fmtDT, isLate } from '../util';
import { Icon, Avatar, StatusBadge, PageHead, Empty, Skeleton } from '../components/ui';

export default function Lucrari() {
  const [jobs, setJobs] = useState(null);
  const [users, setUsers] = useState([]);
  const [params, setParams] = useSearchParams();
  const stare = params.get('stare') || 'toate';
  const setStare = (s) => setParams(s === 'toate' ? {} : { stare: s }, { replace: true });
  const navigate = useNavigate();
  const [tech, setTech] = useState('toti');
  const [tip, setTip] = useState('toate');
  const [q, setQ] = useState('');

  useEffect(() => {
    supabase.from('jobs').select('*, clients(nume)').order('programat_la', { ascending: false }).then(({ data }) => setJobs(data || []));
    supabase.from('users').select('id, nume').eq('rol', 'technician').then(({ data }) => setUsers(data || []));
  }, []);

  const nume = (id) => users.find((u) => u.id === id)?.nume || '-';
  const baza = (jobs || []).filter(
    (j) =>
      (tech === 'toti' || j.technician_id === tech) &&
      (tip === 'toate' || j.tip_lucrare === tip) &&
      (!q || (j.clients?.nume + ' ' + j.descriere).toLowerCase().includes(q.toLowerCase()))
  );
  const potrivit = (j, s) => s === 'toate' || (s === 'intarziate' ? isLate(j) : j.status === s);
  const lista = baza.filter((j) => potrivit(j, stare));
  const filtre = [
    ['toate', 'Toate'],
    ['intarziate', 'Întârziate', '#E5484D'],
    ...Object.entries(STATUS).map(([k, v]) => [k, v.label, v.color]),
  ];

  return (
    <div>
      <PageHead title="Lucrări" sub="Apasă pe un rând ca să deschizi lucrarea.">
        <Link className="btn" to="/lucrare-noua"><Icon name="plus" />Lucrare nouă</Link>
      </PageHead>

      <div className="chips" role="group" aria-label="Filtrează după stare">
        {filtre.map(([k, text, c]) => (
          <button key={k} className={'chip' + (stare === k ? ' on' : '')} aria-pressed={stare === k} onClick={() => setStare(k)}>
            {c && <i className="dot" style={{ background: c }} />}{text}
            <em>{baza.filter((j) => potrivit(j, k)).length}</em>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <label className="search"><Icon name="search" /><input aria-label="Caută client sau descriere" placeholder="Caută client sau descriere" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select aria-label="Tehnician" value={tech} onChange={(e) => setTech(e.target.value)}>
          <option value="toti">Toți tehnicienii</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.nume}</option>)}
        </select>
        <select aria-label="Tip lucrare" value={tip} onChange={(e) => setTip(e.target.value)}>
          <option value="toate">Toate tipurile</option>
          {Object.entries(TIPURI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {!jobs ? <Skeleton rows={5} /> : lista.length === 0 ? (
        <Empty title="Nicio lucrare pentru filtrele alese">
          <button className="ghost" onClick={() => { setStare('toate'); setTech('toti'); setTip('toate'); setQ(''); }}>Șterge filtrele</button>
        </Empty>
      ) : (
        <div className="tablewrap">
          <table className="clickable">
            <thead>
              <tr><th>Client și lucrare</th><th>Tip</th><th>Tehnician</th><th>Programat</th><th>Stare</th><th /></tr>
            </thead>
            <tbody>
              {lista.map((j) => (
                <tr key={j.id} onClick={() => navigate(`/lucrare/${j.id}`)}>
                  <td><Link className="title" to={`/lucrare/${j.id}`} onClick={(e) => e.stopPropagation()}>{j.clients?.nume}</Link><span className="sub">{j.descriere}</span></td>
                  <td>{TIPURI[j.tip_lucrare]}</td>
                  <td><span className="who"><Avatar nume={nume(j.technician_id)} />{nume(j.technician_id)}</span></td>
                  <td className="nowrap">{fmtDT(j.programat_la)}</td>
                  <td>
                    <div className="badges">
                      <StatusBadge status={j.status} />
                      {isLate(j) && <span className="badge" style={{ '--c': '#E5484D' }}>Întârziată</span>}
                      {j.in_afara_zonei && <span className="badge out" style={{ '--c': 'var(--warn)' }}>În afara zonei</span>}
                      {!j.necesita_factura && <span className="badge out" style={{ '--c': 'var(--muted)' }}>Fără factură</span>}
                    </div>
                  </td>
                  <td className="go"><Icon name="chevron" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
