import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { acum, STATUS } from '../util';
import { Icon, Avatar, PageHead, Empty, Skeleton } from '../components/ui';

export default function Echipa() {
  const [users, setUsers] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [form, setForm] = useState(false);
  const [nume, setNume] = useState('');
  const [telefon, setTelefon] = useState('');
  const [email, setEmail] = useState('');
  const [parola, setParola] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [creat, setCreat] = useState(null);

  const incarca = () => {
    supabase.from('users').select('*').order('nume').then(({ data }) => setUsers(data || []));
    supabase.from('jobs').select('id, technician_id, status, programat_la').then(({ data }) => setJobs(data || []));
  };
  useEffect(incarca, []);

  const genereaza = () => {
    const a = 'abcdefghjkmnpqrstuvwxyz23456789';
    let p = '';
    for (let i = 0; i < 8; i++) p += a[Math.floor(Math.random() * a.length)];
    setParola(p);
  };

  async function adauga(e) {
    e.preventDefault();
    setErr('');
    if (nume.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(email) || parola.length < 6) {
      setErr('Completează numele, un email valid și o parolă de minim 6 caractere.');
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.functions.invoke('creare-angajat', { body: { nume: nume.trim(), telefon: telefon.trim(), email: email.trim(), parola } });
    setBusy(false);
    if (error || data?.error) {
      let m = data?.error;
      if (!m && error?.context?.json) { try { m = (await error.context.json()).error; } catch (_) {} }
      setErr(m || 'Nu am putut crea contul. Verifică dacă funcția creare-angajat este instalată.');
      return;
    }
    setCreat({ nume: nume.trim(), email: email.trim(), parola });
    setForm(false); setNume(''); setTelefon(''); setEmail(''); setParola('');
    incarca();
  }

  const copiaza = (t) => navigator.clipboard?.writeText(t);
  const date = creat && `Cont FillTrack\nEmail: ${creat.email}\nParolă: ${creat.parola}`;
  const stat = (id) => {
    const a = jobs.filter((j) => j.technician_id === id);
    return { lucru: a.filter((j) => j.status === 'in_lucru').length, programate: a.filter((j) => j.status === 'programata').length, gata: a.filter((j) => j.status !== 'programata' && j.status !== 'in_lucru').length };
  };
  const tehn = (users || []).filter((u) => u.rol === 'technician');
  const owners = (users || []).filter((u) => u.rol === 'owner');

  return (
    <div>
      <PageHead title="Echipă" sub="Toți angajații și conturile lor din aplicația mobilă.">
        <button className="btn" onClick={() => { setForm(!form); setCreat(null); if (!parola) genereaza(); }}><Icon name="plus" />Angajat nou</button>
      </PageHead>

      {creat && (
        <div className="notice good" role="status">
          <b>Contul lui {creat.nume} a fost creat.</b> Dă-i aceste date; parola nu se mai poate vedea după ce închizi mesajul.
          <pre style={{ margin: '8px 0', whiteSpace: 'pre-wrap' }}>{date}</pre>
          <button className="ghost" onClick={() => copiaza(date)}><Icon name="copy" />Copiază datele</button>{' '}
          <button className="ghost" onClick={() => setCreat(null)}>Închide</button>
        </div>
      )}

      {form && (
        <form className="card form" onSubmit={adauga}>
          <div className="fields two">
            <label>Nume complet<input value={nume} onChange={(e) => setNume(e.target.value)} placeholder="ex. Ion Popescu" /></label>
            <label>Telefon<input value={telefon} onChange={(e) => setTelefon(e.target.value)} placeholder="07xx xxx xxx" /></label>
            <label>Email (folosit la autentificare)<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ion@firma.ro" /></label>
            <label>Parolă<span style={{ display: 'flex', gap: 8 }}><input value={parola} onChange={(e) => setParola(e.target.value)} /><button type="button" className="ghost" onClick={genereaza}><Icon name="key" />Generează</button></span></label>
          </div>
          {err && <div className="notice bad" role="alert">{err}</div>}
          <button className="btn" disabled={busy}>{busy ? 'Se creează…' : 'Creează cont'}</button>
        </form>
      )}

      {!users ? <Skeleton rows={4} /> : tehn.length === 0 ? (
        <Empty title="Niciun angajat încă">Apasă „Angajat nou” ca să creezi primul cont.</Empty>
      ) : (
        <div className="tablewrap">
          <table>
            <thead><tr><th>Angajat</th><th>Contact</th><th>În lucru</th><th>Programate</th><th>Încheiate</th></tr></thead>
            <tbody>
              {tehn.map((u) => { const s = stat(u.id); return (
                <tr key={u.id}>
                  <td><span className="who"><Avatar nume={u.nume} />{u.nume}</span></td>
                  <td><span className="title">{u.email || '-'}</span><span className="sub">{u.telefon || '-'}</span></td>
                  <td>{s.lucru}</td><td>{s.programate}</td><td>{s.gata}</td>
                </tr>); })}
            </tbody>
          </table>
        </div>
      )}
      {owners.length > 0 && <p className="sub" style={{ marginTop: 12 }}>Administrator: {owners.map((o) => o.nume).join(', ')}</p>}
    </div>
  );
}
