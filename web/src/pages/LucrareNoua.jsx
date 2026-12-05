import React, { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { supabase } from '../supabase';
import MapView from '../components/MapView';
import { TIPURI } from '../util';
import { Icon, PageHead } from '../components/ui';

export default function LucrareNoua() {
  const { profile } = useOutletContext();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [clients, setClients] = useState([]);
  const [techs, setTechs] = useState([]);
  const [clientId, setClientId] = useState('');
  const [clientNou, setClientNou] = useState('');
  const [telefonNou, setTelefonNou] = useState('');
  const [descriere, setDescriere] = useState('');
  const [tip, setTip] = useState('reparatie');
  const [tehnician, setTehnician] = useState('');
  const [programat, setProgramat] = useState('');
  const [adresa, setAdresa] = useState('');
  const [poz, setPoz] = useState(null);
  const [necesita, setNecesita] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from('clients').select('*').order('nume').then(({ data }) => {
      setClients(data || []);
      // venit din pagina Clienți: client și tip precompletate
      const cid = params.get('client');
      const cl = cid && (data || []).find((x) => x.id === cid);
      if (cl) {
        setClientId(cl.id);
        setAdresa(cl.adresa || '');
        if (cl.lat != null) setPoz({ lat: cl.lat, lng: cl.lng });
      }
      const t = params.get('tip');
      if (t && TIPURI[t]) setTip(t);
      if (cl && t === 'revizie') setDescriere('Revizie anuală centrală termică');
    });
    supabase.from('users').select('id, nume').eq('rol', 'technician').then(({ data }) => {
      setTechs(data || []);
      if (data && data[0]) setTehnician(data[0].id);
    });
    const d = new Date(Date.now() + 3600000);
    d.setMinutes(0, 0, 0);
    const pad = (n) => String(n).padStart(2, '0');
    setProgramat(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`);
  }, []);

  function alegeClient(id) {
    setClientId(id);
    const c = clients.find((x) => x.id === id);
    if (c) {
      setAdresa(c.adresa || '');
      if (c.lat != null) setPoz({ lat: c.lat, lng: c.lng });
    }
  }

  // Nominatim: maximum 1 cerere pe secundă, de aceea căutarea se face doar la apăsarea butonului
  async function cautaAdresa() {
    setMsg('');
    if (!adresa.trim()) return;
    try {
      const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ro&q=' + encodeURIComponent(adresa));
      const d = await r.json();
      if (d[0]) {
        setPoz({ lat: Number(d[0].lat), lng: Number(d[0].lon) });
        setMsg('Adresă găsită. Poți muta pinul cu un click pe hartă.');
      } else setMsg('Adresa nu a fost găsită. Fă click pe hartă ca să pui pinul manual.');
    } catch (e) {
      setMsg('Căutarea nu merge acum. Fă click pe hartă ca să pui pinul manual.');
    }
  }

  async function salveaza() {
    setErr('');
    if (!descriere.trim()) return setErr('Scrie o descriere.');
    if (!tehnician) return setErr('Alege un tehnician.');
    if (!clientId && !clientNou.trim()) return setErr('Alege un client sau scrie numele unui client nou.');
    if (!poz) return setErr('Caută adresa sau fă click pe hartă ca să pui locația lucrării.');
    setSaving(true);
    try {
      let cid = clientId;
      if (!cid) {
        const { data, error } = await supabase
          .from('clients')
          .insert({ company_id: profile.company_id, nume: clientNou.trim(), telefon: telefonNou.trim() || null, adresa, lat: poz.lat, lng: poz.lng })
          .select()
          .single();
        if (error) throw error;
        cid = data.id;
      }
      const { data: tpl } = await supabase.from('checklist_templates').select('nr, pas').eq('tip_lucrare', tip).order('nr');
      const checklist = (tpl || []).map((t) => ({ nr: t.nr, pas: t.pas, facut: false }));
      const { error } = await supabase.from('jobs').insert({
        company_id: profile.company_id,
        client_id: cid,
        technician_id: tehnician,
        descriere: descriere.trim(),
        adresa,
        lat: poz.lat,
        lng: poz.lng,
        tip_lucrare: tip,
        programat_la: new Date(programat).toISOString(),
        necesita_factura: necesita,
        status: 'programata',
        checklist,
      });
      if (error) throw error;
      navigate('/lucrari');
    } catch (e) {
      setErr('Nu am putut salva: ' + (e.message || e));
    }
    setSaving(false);
  }

  return (
    <div>
      <PageHead title="Lucrare nouă" sub="După salvare, lucrarea apare pe telefonul tehnicianului." />
      <div className="newgrid">
        <div>
          <section className="card form">
            <h3>Client</h3>
            <label htmlFor="client">Client existent</label>
            <select id="client" value={clientId} onChange={(e) => alegeClient(e.target.value)}>
              <option value="">Client nou</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.nume}</option>)}
            </select>
            {!clientId && (
              <div className="fields two">
                <div><label htmlFor="nume">Nume client nou</label><input id="nume" value={clientNou} onChange={(e) => setClientNou(e.target.value)} /></div>
                <div><label htmlFor="tel">Telefon</label><input id="tel" type="tel" value={telefonNou} onChange={(e) => setTelefonNou(e.target.value)} /></div>
              </div>
            )}
          </section>
          <section className="card form">
            <h3>Lucrare</h3>
            <label htmlFor="desc">Descriere</label>
            <textarea id="desc" rows={2} value={descriere} onChange={(e) => setDescriere(e.target.value)} placeholder="Ex.: Revizie anuală centrală termică" />
            <label>Tip lucrare</label>
            <div className="chips" role="group" aria-label="Tip lucrare">
              {Object.entries(TIPURI).map(([k, v]) => <button type="button" key={k} className={'chip' + (tip === k ? ' on' : '')} aria-pressed={tip === k} onClick={() => setTip(k)}>{v}</button>)}
            </div>
            <div className="fields two">
              <div><label htmlFor="tech">Tehnician</label>
                <select id="tech" value={tehnician} onChange={(e) => setTehnician(e.target.value)}>
                  {techs.map((t) => <option key={t.id} value={t.id}>{t.nume}</option>)}
                </select></div>
              <div><label htmlFor="data">Programat la</label><input id="data" type="datetime-local" value={programat} onChange={(e) => setProgramat(e.target.value)} /></div>
            </div>
            <label className="toggle"><input type="checkbox" checked={necesita} onChange={(e) => setNecesita(e.target.checked)} /><span>Lucrarea necesită factură<small>Debifează la revizii sau verificări fără factură.</small></span></label>
          </section>
        </div>
        <section className="card form place">
          <h3>Locație</h3>
          <label htmlFor="adr">Adresa</label>
          <div className="row nowrap-row">
            <input id="adr" value={adresa} onChange={(e) => setAdresa(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && cautaAdresa()} placeholder="Strada, număr, oraș" />
            <button className="ghost" onClick={cautaAdresa}><Icon name="search" />Caută adresa</button>
          </div>
          <p className="muted">{msg || 'Poți pune sau muta pinul cu un click pe hartă.'}</p>
          <MapView pinPos={poz} onMapClick={setPoz} height={430} />
          <p className="muted">{poz ? `Coordonate: ${poz.lat.toFixed(5)}, ${poz.lng.toFixed(5)}` : 'Locația nu e aleasă încă.'}</p>
        </section>
      </div>
      <div className="savebar">
        {err && <p className="err" role="alert">{err}</p>}
        <button onClick={salveaza} disabled={saving}><Icon name="send" />{saving ? 'Se salvează…' : 'Salvează și trimite la tehnician'}</button>
      </div>
    </div>
  );
}
