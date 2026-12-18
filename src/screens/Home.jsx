import { useState } from 'react'
import { DAYS, addDays, formatDue, nowHHMM, todayISO, weekday } from '../lib/dates.js'
import { isCardDue, progressMap } from '../lib/progress.js'
import { DeleteButton, Field, Icon, ShareToggle, SharedBadge, Sheet } from '../ui.jsx'
import Packs from '../Packs.jsx'

export default function Home({ db, save, remove, go, startQuiz, isMine, authorOf, klass }) {
  const [adding, setAdding] = useState(false)
  const today = weekday()
  const now = nowHHMM()
  const todaySlots = db.slots.filter((s) => s.day === today).sort((a, b) => a.start.localeCompare(b.start))
  const next = todaySlots.find((s) => s.end > now)
  const pm = progressMap(db)
  const dueCards = db.cards.filter((c) => isCardDue(pm, c))
  const dueDecks = new Set(dueCards.map((c) => c.deckId)).size
  const marked = new Set(db.marks.map((m) => m.refId))
  const isDone = (t) => (isMine(t) ? t.done : marked.has(t.id))
  const markDone = (t) => (isMine(t) ? save('tasks', { ...t, done: true }) : save('marks', { refId: t.id, classId: null }))
  const tasks = db.tasks.filter((t) => !isDone(t)).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'))
  const soon = tasks.filter((t) => t.due && t.due <= addDays(todayISO(), 1))
  const isEmpty = !db.slots.length && !db.decks.length && !db.subjects.length && !db.tasks.length

  return (
    <>
      <h1 className="hello">Bonjour !</h1>
      <p className="muted">{DAYS[today]} {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</p>

      <Packs db={db} save={save} isMine={isMine} />

      {isEmpty && (
        <section className="card intro">
          <h2>Bienvenue sur StudyTime</h2>
          <p>Commence par ajouter ton emploi du temps, tes matières ou un premier paquet de fiches.</p>
          <div className="row wrap">
            <button className="btn" onClick={() => go('plan')}>Mon emploi du temps</button>
            <button className="btn ghost" onClick={() => go('decks')}>Créer des fiches</button>
          </div>
        </section>
      )}

      {soon.length > 0 && (
        <section className="card reminder" role="status">
          <h2>Rappel</h2>
          <p>{soon.map((t) => `${t.title} (${formatDue(t.due).toLowerCase()})`).join(', ')}</p>
        </section>
      )}

      <section className="card">
        <h2>{next ? (next.start <= now ? 'En cours' : 'Prochain cours') : "Aujourd'hui"}</h2>
        {next ? (
          <div className="slot">
            <span className="slot-time">{next.start}</span>
            <span className="bar" style={{ background: next.color }} />
            <div><div className="strong">{next.subject}</div><div className="muted small">{[next.room, next.teacher].filter(Boolean).join(' · ')}</div></div>
          </div>
        ) : (
          <p className="muted">{todaySlots.length ? 'Plus de cours pour aujourd\u2019hui.' : 'Aucun cours prévu aujourd\u2019hui.'}</p>
        )}
      </section>

      <section className="card accent">
        <h2>Révisions du jour</h2>
        <p>{dueCards.length ? `${dueCards.length} fiche${dueCards.length > 1 ? 's' : ''} à revoir dans ${dueDecks} paquet${dueDecks > 1 ? 's' : ''}` : 'Rien à revoir pour l\u2019instant, bravo !'}</p>
        {dueCards.length > 0 && <button className="btn light" onClick={() => startQuiz(null)}>Commencer le quiz</button>}
      </section>

      <section className="card">
        <div className="row between">
          <h2>À faire</h2>
          <button className="btn small ghost" onClick={() => setAdding(true)}><Icon name="plus" size={18} /> Ajouter</button>
        </div>
        {tasks.length === 0 && <p className="muted">Aucun devoir ni contrôle noté.</p>}
        <ul className="tasks">
          {tasks.map((t) => (
            <li key={t.id}>
              <button className="check" onClick={() => markDone(t)} aria-label={`Marquer « ${t.title} » comme fait`}><Icon name="check" size={16} /></button>
              <span className="grow task-title">{t.title}<SharedBadge item={t} authorOf={authorOf} /></span>
              <span className={t.due && t.due <= todayISO() ? 'due warn' : 'due'}>{formatDue(t.due)}</span>
              {isMine(t) && <DeleteButton icon what={`« ${t.title} »`} onConfirm={() => remove('tasks', t.id)} />}
            </li>
          ))}
        </ul>
      </section>

      {adding && <TaskForm klass={klass} onClose={() => setAdding(false)} onSave={(t) => { save('tasks', t); setAdding(false) }} />}
    </>
  )
}

function TaskForm({ klass, onClose, onSave }) {
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const [classId, setClassId] = useState(null)
  return (
    <Sheet title="Nouveau devoir ou contrôle" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (title.trim()) onSave({ title: title.trim(), due, done: false, classId }) }}>
        <Field label="Quoi ?"><input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. : contrôle de physique" required /></Field>
        <Field label="Pour quand ?"><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        <ShareToggle klass={klass} value={classId} onChange={setClassId} />
        <button className="btn full">Enregistrer</button>
      </form>
    </Sheet>
  )
}
