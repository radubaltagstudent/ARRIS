import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import { APP_NAME, SLOGAN } from '../config';
import logoFull from '../assets/logo-full.png';
import { STATUS } from '../util';

export default function Login() {
  const [email, setEmail] = useState('');
  const [parola, setParola] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function login(e) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: parola });
    setLoading(false);
    if (error) setErr(/invalid/i.test(error.message) ? 'Email sau parolă greșite.' : error.message);
    else navigate('/');
  }

  const drum = ['programata', 'in_lucru', 'semnata', 'facturata', 'incasata'];

  return (
    <main className="login">
      <section className="hero">
        <div className="brand"><img className="wordmark" src={logoFull} alt={APP_NAME} /></div>
        <h1>{SLOGAN}</h1>
        <p>Vezi unde sunt tehnicienii, aprobă devizele semnate și urmărește banii până ajung în cont.</p>
        <ol>
          {drum.map((d, i) => <li key={d} style={{ '--c': STATUS[d].color, '--i': i }}><i />{STATUS[d].label}</li>)}
        </ol>
      </section>
      <section className="enter">
        <form onSubmit={login}>
          <h2>Autentificare patron</h2>
          <label htmlFor="email">Email</label>
          <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="username" />
          <label htmlFor="parola">Parola</label>
          <input id="parola" value={parola} onChange={(e) => setParola(e.target.value)} type="password" autoComplete="current-password" />
          {err && <p className="err" role="alert">{err}</p>}
          <button disabled={loading || !email || !parola}>{loading ? 'Se conectează…' : 'Intră în cont'}</button>
        </form>
      </section>
    </main>
  );
}
