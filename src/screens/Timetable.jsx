import { useState } from 'react'
import { PALETTE } from '../lib/colors.js'
import { DAYS, DAYS_SHORT, weekday } from '../lib/dates.js'
import { ColorPicker, DeleteButton, Empty, Field, Icon, PageHead, ShareToggle, SharedBadge, Sheet } from '../ui.jsx'

export default function Timetable({ db, save, remove, isMine, authorOf, klass }) {
  const [day, setDay] = useState(weekday())
  const [editing, setEditing] = useState(null)
  const days = DAYS_SHORT
  const slots = db.slots.filter((s) => s.day === day).sort((a, b) => a.start.localeCompare(b.start))

  return (
    <>
      <PageHead title="Emploi du temps" action={<button className="btn" onClick={() => setEditing({ day })}><Icon name="plus" size={18} /> Cours</button>} />
      <div className="days" role="tablist" aria-label="Jour">
        {days.map((d, i) => (
          <button key={d} role="tab" aria-selected={i === day} className={i === day ? 'on' : ''} onClick={() => setDay(i)}>{d}</button>
        ))}
      </div>
      {slots.length === 0 && <Empty title={`Rien le ${DAYS[day].toLowerCase()}`} text="Ajoute les cours de ce jour avec le bouton « + Cours »." />}
      <div className="list">
        {slots.map((s) => (
          <button key={s.id} className="card item slot-card" onClick={() => isMine(s) && setEditing(s)}>
            <span className="slot-time">{s.start}<br /><span className="muted small">{s.end}</span></span>
            <span className="bar" style={{ background: s.color }} />
            <span className="grow left">
              <span className="strong">{s.subject}</span>
              <span className="muted small">{[s.room, s.teacher].filter(Boolean).join(' · ')}</span>
              <SharedBadge item={s} authorOf={authorOf} />
            </span>
          </button>
        ))}
      </div>
      {editing && <SlotForm slot={editing} klass={klass} subjects={db.subjects.filter(isMine)} onClose={() => setEditing(null)}
        onSave={(s) => { save('slots', s); setEditing(null); setDay(s.day) }}
        onDelete={editing.id ? () => { remove('slots', editing.id); setEditing(null) } : null} />}
    </>
  )
}

function SlotForm({ slot, subjects, klass, onClose, onSave, onDelete }) {
  const [f, setF] = useState({ start: '08:00', end: '09:00', subject: '', room: '', teacher: '', color: PALETTE[0], ...slot })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const pickSubject = (name) => {
    const s = subjects.find((x) => x.name === name)
    setF({ ...f, subject: name, color: s ? s.color : f.color })
  }
  return (
    <Sheet title={slot.id ? 'Modifier le cours' : 'Ajouter un cours'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (f.subject.trim() && f.end > f.start) onSave({ ...f, day: Number(f.day), subject: f.subject.trim() }) }}>
        <Field label="Matière">
          <input autoFocus list="subject-names" value={f.subject} onChange={(e) => pickSubject(e.target.value)} placeholder="Ex. : Mathématiques" required />
          <datalist id="subject-names">{subjects.map((s) => <option key={s.id} value={s.name} />)}</datalist>
        </Field>
        <Field label="Jour">
          <select value={f.day} onChange={set('day')}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
        </Field>
        <div className="row gap">
          <Field label="Début"><input type="time" value={f.start} onChange={set('start')} required /></Field>
          <Field label="Fin"><input type="time" value={f.end} onChange={set('end')} required /></Field>
        </div>
        {f.end <= f.start && <p className="error-text">L'heure de fin doit être après le début.</p>}
        <div className="row gap">
          <Field label="Salle"><input value={f.room} onChange={set('room')} placeholder="B12" /></Field>
          <Field label="Prof"><input value={f.teacher} onChange={set('teacher')} placeholder="Mme Martin" /></Field>
        </div>
        <ColorPicker value={f.color} onChange={(color) => setF({ ...f, color })} />
        <ShareToggle klass={klass} value={f.classId} onChange={(classId) => setF({ ...f, classId })} />
        <button className="btn full">Enregistrer</button>
        {onDelete && <DeleteButton label="Supprimer ce cours" onConfirm={onDelete} />}
      </form>
    </Sheet>
  )
}
