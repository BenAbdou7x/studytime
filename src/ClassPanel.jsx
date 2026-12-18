import { useState } from 'react'
import { DeleteButton, Field } from './ui.jsx'

export default function ClassPanel({ klass, members, me, actions }) {
  const [mode, setMode] = useState('join')
  const [name, setName] = useState('')
  const [myName, setMyName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)

  const run = async (fn) => {
    setBusy(true); setErr('')
    try { await fn() } catch (e) { setErr(e.message || String(e)) }
    setBusy(false)
  }

  if (klass) {
    const copy = async () => {
      try { await navigator.clipboard.writeText(klass.code); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* copie refusée */ }
    }
    return (
      <section className="panel">
        <h3>Ma classe : {klass.name}</h3>
        <p className="muted small">Donne ce code à tes camarades pour qu'ils rejoignent la classe :</p>
        <div className="row gap">
          <span className="class-code" aria-label={'Code de la classe : ' + klass.code.split('').join(' ')}>{klass.code}</span>
          <button className="btn soft" onClick={copy}>{copied ? 'Copié !' : 'Copier'}</button>
        </div>
        <p className="muted small">{members.length} membre{members.length > 1 ? 's' : ''} : {members.map((m) => (m.user_id === me ? 'toi' : m.display_name || 'un camarade')).join(', ')}</p>
        {err && <p className="error-text">{err}</p>}
        <DeleteButton label="Quitter la classe" onConfirm={() => run(actions.leave)} />
      </section>
    )
  }

  return (
    <section className="panel">
      <h3>Ma classe</h3>
      <p className="muted small">Rejoins ta classe pour partager fiches, cours, horaires et devoirs.</p>
      <div className="seg" role="tablist" aria-label="Rejoindre ou créer">
        <button role="tab" aria-selected={mode === 'join'} className={mode === 'join' ? 'on' : ''} onClick={() => setMode('join')}>Rejoindre</button>
        <button role="tab" aria-selected={mode === 'create'} className={mode === 'create' ? 'on' : ''} onClick={() => setMode('create')}>Créer</button>
      </div>
      <form onSubmit={(e) => {
        e.preventDefault()
        run(() => (mode === 'join' ? actions.join(code, myName) : actions.create(name, myName)))
      }}>
        {mode === 'join'
          ? <Field label="Code de la classe"><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Ex. : K7M2QX" maxLength={6} autoCapitalize="characters" required /></Field>
          : <Field label="Nom de la classe"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. : 1ère S2" maxLength={60} required /></Field>}
        <Field label="Ton prénom (visible par la classe)"><input value={myName} onChange={(e) => setMyName(e.target.value)} placeholder="Ex. : Sara" maxLength={40} required /></Field>
        {err && <p className="error-text">{err}</p>}
        <button className="btn full" disabled={busy}>{busy ? 'Un instant…' : mode === 'join' ? 'Rejoindre la classe' : 'Créer la classe'}</button>
      </form>
    </section>
  )
}
