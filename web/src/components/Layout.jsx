import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { supabase } from '../supabase';
import { APP_NAME } from '../config';
import logoFull from '../assets/logo-full.png';
import { Icon, Avatar } from './ui';

export default function Layout() {
  const [st, setSt] = useState({ loading: true, session: null, profile: null });

  useEffect(() => {
    let alive = true;
    async function incarca(session) {
      if (!session) {
        if (alive) setSt({ loading: false, session: null, profile: null });
        return;
      }
      const { data: profile } = await supabase.from('users').select('*').eq('id', session.user.id).maybeSingle();
      if (alive) setSt({ loading: false, session, profile });
    }
    supabase.auth.getSession().then(({ data }) => incarca(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) incarca(null);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // numerele din meniu (doar citire)
  const { pathname } = useLocation();
  const [nr, setNr] = useState({});
  const [schimbari, setSchimbari] = useState(0);
  const esteOwner = st.profile?.rol === 'owner';
  useEffect(() => {
    if (!esteOwner) return;
    const ch = supabase.channel('meniu').on('postgres_changes', { event: '*', schema: 'public', table: 'jobs' }, () => setSchimbari((n) => n + 1)).subscribe();
    const t = setInterval(() => setSchimbari((n) => n + 1), 20000);
    return () => {
      clearInterval(t);
      supabase.removeChannel(ch);
    };
  }, [esteOwner]);
  useEffect(() => {
    if (!esteOwner) return;
    Promise.all(['semnata', 'facturata'].map((s) => supabase.from('jobs').select('id', { count: 'exact', head: true }).eq('status', s)))
      .then(([a, b]) => setNr({ devize: a.count || 0, neincasate: b.count || 0 }));
  }, [esteOwner, pathname, schimbari]);

  if (st.loading) return <main>Se încarcă…</main>;
  if (!st.session) return <Navigate to="/login" replace />;
  if (!st.profile) {
    return (
      <main>
        <div className="card">
          <h2>Contul nu are profil în firmă</h2>
          <p>Spune-i lui P2 să ruleze scriptul <code>03_seed.sql</code> după ce a creat conturile.</p>
          <button onClick={() => supabase.auth.signOut()}>Ieși</button>
        </div>
      </main>
    );
  }
  if (st.profile.rol !== 'owner') {
    return (
      <main>
        <div className="card">
          <h2>Acesta este un cont de tehnician</h2>
          <p>Folosește aplicația Android. Dashboardul este pentru patron.</p>
          <button onClick={() => supabase.auth.signOut()}>Ieși</button>
        </div>
      </main>
    );
  }

  const meniu = [
    { to: '/', end: true, icon: 'map', text: 'Hartă' },
    { to: '/lucrari', icon: 'list', text: 'Lucrări' },
    { to: '/clienti', icon: 'home', text: 'Clienți' },
    { to: '/echipa', icon: 'users', text: 'Echipă' },
    { to: '/devize', icon: 'check', text: 'Devize de aprobat', nr: nr.devize },
    { to: '/neincasate', icon: 'money', text: 'Neîncasate', nr: nr.neincasate },
    { to: '/preturi', icon: 'tag', text: 'Prețuri' },
  ];
  const link = ({ isActive }) => (isActive ? 'active' : '');
  return (
    <div className="shell">
      <nav className="side">
        <Link to="/" className="brand" aria-label={APP_NAME}><img className="wordmark" src={logoFull} alt={APP_NAME} /></Link>
        <Link to="/lucrare-noua" className="btn newjob"><Icon name="plus" />Lucrare nouă</Link>
        <div className="links">
          {meniu.map((m) => (
            <NavLink key={m.to} to={m.to} end={m.end} className={link}>
              <Icon name={m.icon} /><span>{m.text}</span>
              {m.nr > 0 && <em aria-label={`${m.nr} în așteptare`}>{m.nr}</em>}
            </NavLink>
          ))}
        </div>
        <div className="me">
          <Avatar nume={st.profile.nume} />
          <span>{st.profile.nume}</span>
          <button className="icon" title="Ieși din cont" aria-label="Ieși din cont" onClick={() => supabase.auth.signOut().then(() => (window.location.href = '/login'))}><Icon name="out" /></button>
        </div>
      </nav>
      <main>
        <Outlet context={{ profile: st.profile }} />
      </main>
    </div>
  );
}
