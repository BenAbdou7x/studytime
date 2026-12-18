import { useRef, useState } from 'react'
import { applyImport, exportData, parseImport, summarize } from './lib/importExport.js'
import { todayISO } from './lib/dates.js'

export default function DataPanel({ db, save, isMine }) {
  const input = useRef(null)
  const [pending, setPending] = useState(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setErr(''); setMsg('')
    try {
      setPending(parseImport(await file.text()))
    } catch (x) {
      setErr(x.message)
    }
  }

  const confirm = () => {
    applyImport(pending, db, save, isMine)
    setMsg(`Importé : ${summarize(pending)}.`)
    setPending(null)
  }

  const download = () => {
    const blob = new Blob([exportData(db, isMine)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `studytime-${todayISO()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  return (
    <section className="panel">
      <h3>Mes données</h3>
      <p className="muted small">Importe des fiches et des cours depuis un fichier StudyTime (.json), ou télécharge une sauvegarde des tiens.</p>
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={pick} />
      {pending ? (
        <div className="confirm-box">
          <p>Ce fichier contient {summarize(pending)}. Tout sera ajouté à tes données, rien ne sera effacé.</p>
          <div className="row gap">
            <button className="btn ghost grow" onClick={() => setPending(null)}>Annuler</button>
            <button className="btn grow" onClick={confirm}>Importer</button>
          </div>
        </div>
      ) : (
        <div className="row gap">
          <button className="btn soft grow" onClick={() => input.current.click()}>Importer un fichier</button>
          <button className="btn ghost grow" onClick={download}>Sauvegarder</button>
        </div>
      )}
      {msg && <p className="ok-text" role="status">{msg}</p>}
      {err && <p className="error-text" role="alert">{err}</p>}
    </section>
  )
}
