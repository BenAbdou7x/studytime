import { useEffect, useState } from 'react'
import { applyImport, parseImport } from './lib/importExport.js'

// Fiches et cours prêts à l'emploi, livrés avec l'appli (dossier public/packs).
export default function Packs({ db, save, isMine }) {
  const [packs, setPacks] = useState([])
  const [busy, setBusy] = useState(null)
  const [err, setErr] = useState('')
  const added = new Set(db.marks.map((m) => m.refId))

  useEffect(() => {
    fetch('./packs/index.json').then((r) => (r.ok ? r.json() : [])).then(setPacks).catch(() => setPacks([]))
  }, [])

  const add = async (p) => {
    setBusy(p.id); setErr('')
    try {
      const r = await fetch('./packs/' + p.file)
      if (!r.ok) throw new Error('Téléchargement impossible, vérifie ta connexion.')
      applyImport(parseImport(await r.text()), db, save, isMine)
      save('marks', { refId: 'pack:' + p.id, classId: null })
    } catch (e) {
      setErr(e.message)
    }
    setBusy(null)
  }

  const todo = packs.filter((p) => !added.has('pack:' + p.id))
  if (!todo.length) return null
  return (
    <section className="card pack">
      <h2>Fiches prêtes à ajouter</h2>
      {todo.map((p) => (
        <div key={p.id} className="row gap">
          <div className="grow"><div className="strong">{p.title}</div><div className="muted small">{p.summary}</div></div>
          <button className="btn" disabled={busy === p.id} onClick={() => add(p)}>{busy === p.id ? 'Ajout…' : 'Ajouter'}</button>
        </div>
      ))}
      {err && <p className="error-text" role="alert">{err}</p>}
    </section>
  )
}
