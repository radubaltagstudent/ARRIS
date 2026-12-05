import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const totalLinie = (l) => l.cantitate * l.pret * (1 + l.tva / 100)
const totalJob = (j) => (j.job_lines || []).reduce((s, l) => s + totalLinie(l), 0)
const linkClient = (id) => `${import.meta.env.VITE_MOBILE_URL}/r/${id}`

export default function Devize() {
  const [joburi, setJoburi] = useState([])

  async function incarca() {
    const { data } = await supabase
      .from('jobs')
      .select('*, clients(nume, telefon), job_lines(*)')
      .eq('status', 'semnata')
      .order('finished_at', { ascending: false })
    setJoburi(data || [])
  }

  useEffect(() => { incarca() }, [])

  async function aproba(j) {
    const numar = 'PH-' + String(Date.now()).slice(-6)
    await supabase.from('invoices').upsert({ job_id: j.id, numar, total: totalJob(j), status: 'emisa' })
    await supabase.from('jobs').update({ status: 'facturata' }).eq('id', j.id)
    incarca()
  }

  return (
    <div>
      <h2>Devize de aprobat</h2>
      {joburi.length === 0 && <p>Nu sunt devize în așteptare.</p>}
      {joburi.map((j) => (
        <div key={j.id} style={{ border: '1px solid #ddd', padding: 12, marginBottom: 12 }}>
          <b>{j.clients?.nume}</b> – {j.descriere}
          <table cellPadding='4'>
            <tbody>
              {(j.job_lines || []).map((l) => (
                <tr key={l.id}><td>{l.denumire}</td><td>{l.cantitate} x {l.pret}</td><td>{totalLinie(l).toFixed(2)} lei</td></tr>
              ))}
            </tbody>
          </table>
          <b>Total cu TVA: {totalJob(j).toFixed(2)} lei</b><br />
          <a href={linkClient(j.id)} target='_blank'>Vezi raportul clientului</a>{' '}
          <button onClick={() => aproba(j)}>Aprobă și trimite</button>{' '}
          <a href={`https://wa.me/?text=${encodeURIComponent('Raportul și devizul lucrării: ' + linkClient(j.id))}`} target='_blank'>Trimite pe WhatsApp</a>
        </div>
      ))}
    </div>
  )
}

