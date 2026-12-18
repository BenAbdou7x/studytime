import { useState } from 'react'
import { PALETTE } from '../lib/colors.js'
import { ColorPicker, DeleteButton, Empty, Field, Icon, PageHead, ShareToggle, SharedBadge, Sheet } from '../ui.jsx'

const norm = (s) => (s || '').trim().toLowerCase()

export default function Courses({ db, save, remove, isMine, authorOf, klass }) {
  const [subjectId, setSubjectId] = useState(null)
  const [courseId, setCourseId] = useState(null)
  const [editSubject, setEditSubject] = useState(null)
  const [editCourse, setEditCourse] = useState(null)
  const [q, setQ] = useState('')

  // Mes matières + celles des cours partagés par la classe (regroupées par nom).
  const mySubjects = db.subjects.filter(isMine)
  const subjects = [...mySubjects]
  for (const c of db.courses) {
    if (isMine(c) || !c.subjectName) continue
    if (!subjects.some((s) => norm(s.name) === norm(c.subjectName))) {
      subjects.push({ id: 'shared:' + norm(c.subjectName), name: c.subjectName, color: c.subjectColor || '#64748B', virtual: true })
    }
  }
  const coursesOf = (s) => db.courses.filter((c) => (isMine(c) ? c.subjectId === s.id : norm(c.subjectName) === norm(s.name)))
  const subjectOf = (c) => subjects.find((s) => (isMine(c) ? s.id === c.subjectId : norm(s.name) === norm(c.subjectName)))

  const subject = subjects.find((s) => s.id === subjectId)
  const course = db.courses.find((c) => c.id === courseId)
  const needle = norm(q)
  const results = needle ? db.courses.filter((c) => norm(c.title + ' ' + (c.content || '')).includes(needle)) : []

  const saveCourse = (c) => {
    const s = mySubjects.find((x) => x.id === c.subjectId)
    // Le nom de la matière voyage avec le cours partagé, pour que la classe sache où le ranger.
    return save('courses', { ...c, subjectName: s?.name || c.subjectName || '', subjectColor: s?.color || c.subjectColor })
  }

  const forms = (
    <>
      {editSubject && <SubjectForm subject={editSubject} onClose={() => setEditSubject(null)}
        onSave={(s) => { save('subjects', s); setEditSubject(null) }}
        onDelete={editSubject.id ? () => { remove('subjects', editSubject.id); setEditSubject(null); setSubjectId(null) } : null} />}
      {editCourse && <CourseForm course={editCourse} klass={klass} onClose={() => setEditCourse(null)}
        onSave={(c) => { const saved = saveCourse(c); setEditCourse(null); setCourseId(saved.id) }} />}
    </>
  )

  if (course) {
    const mine = isMine(course)
    return (
      <>
        <PageHead title={course.title} onBack={() => setCourseId(null)}
          action={mine && <button className="icon-btn" onClick={() => setEditCourse(course)} aria-label="Modifier le cours"><Icon name="edit" /></button>} />
        <p className="muted">{subjectOf(course)?.name || course.subjectName}{course.date ? ' · ' + new Date(course.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}</p>
        <SharedBadge item={course} authorOf={authorOf} />
        <article className="card note pre">{course.content || <span className="muted">Pas encore de contenu.{mine ? ' Appuie sur le crayon pour écrire ton cours.' : ''}</span>}</article>
        {mine && <DeleteButton label="Supprimer ce cours" className="btn danger" onConfirm={() => { remove('courses', course.id); setCourseId(null) }} />}
        {forms}
      </>
    )
  }

  if (subject) {
    const list = coursesOf(subject).sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    return (
      <>
        <PageHead title={subject.name} onBack={() => setSubjectId(null)}
          action={!subject.virtual && <button className="icon-btn" onClick={() => setEditSubject(subject)} aria-label="Modifier la matière"><Icon name="edit" /></button>} />
        {subject.virtual
          ? <p className="muted small">Matière créée par un camarade. Crée une matière du même nom pour y ajouter tes propres cours.</p>
          : <button className="btn" onClick={() => setEditCourse({ subjectId: subject.id, date: new Date().toISOString().slice(0, 10) })}><Icon name="plus" size={18} /> Nouveau cours</button>}
        {list.length === 0 && <Empty title="Aucun cours" text="Ajoute ton premier cours dans cette matière : un titre, puis tes notes." />}
        <CourseList courses={list} open={setCourseId} authorOf={authorOf} />
        {forms}
      </>
    )
  }

  return (
    <>
      <PageHead title="Mes cours" action={<button className="btn" onClick={() => setEditSubject({})}><Icon name="plus" size={18} /> Matière</button>} />
      <Field label="Rechercher dans mes cours">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ex. : dérivées, Révolution…" />
      </Field>
      {needle ? (
        <>
          <p className="muted">{results.length} résultat{results.length > 1 ? 's' : ''}</p>
          <CourseList courses={results} open={setCourseId} authorOf={authorOf} subjectOf={subjectOf} />
        </>
      ) : (
        <>
          {subjects.length === 0 && <Empty title="Aucune matière" text="Crée tes matières (Maths, Français…) pour y ranger tes cours." />}
          <div className="grid2">
            {subjects.map((s) => {
              const n = coursesOf(s).length
              return (
                <button key={s.id} className="card subject" onClick={() => setSubjectId(s.id)}>
                  <span className="pill" style={{ background: s.color }} />
                  <span className="strong">{s.name}</span>
                  <span className="muted small">{n} cours</span>
                </button>
              )
            })}
          </div>
        </>
      )}
      {forms}
    </>
  )
}

function CourseList({ courses, open, subjectOf, authorOf }) {
  return (
    <div className="list">
      {courses.map((c) => (
        <button key={c.id} className="card item left" onClick={() => open(c.id)}>
          <span className="grow">
            <span className="strong">{c.title}</span>
            <span className="muted small clamp">{subjectOf ? (subjectOf(c)?.name || c.subjectName) + ' · ' : ''}{(c.content || '').slice(0, 90)}</span>
            <SharedBadge item={c} authorOf={authorOf} />
          </span>
        </button>
      ))}
    </div>
  )
}

function SubjectForm({ subject, onClose, onSave, onDelete }) {
  const [name, setName] = useState(subject.name || '')
  const [color, setColor] = useState(subject.color || PALETTE[0])
  return (
    <Sheet title={subject.id ? 'Modifier la matière' : 'Nouvelle matière'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) onSave({ ...subject, name: name.trim(), color }) }}>
        <Field label="Nom"><input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. : Mathématiques" required /></Field>
        <ColorPicker value={color} onChange={setColor} />
        <button className="btn full">Enregistrer</button>
        {onDelete && <DeleteButton label="Supprimer la matière et ses cours" onConfirm={onDelete} />}
      </form>
    </Sheet>
  )
}

function CourseForm({ course, klass, onClose, onSave }) {
  const [title, setTitle] = useState(course.title || '')
  const [date, setDate] = useState(course.date || '')
  const [content, setContent] = useState(course.content || '')
  const [classId, setClassId] = useState(course.classId || null)
  return (
    <Sheet title={course.id ? 'Modifier le cours' : 'Nouveau cours'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (title.trim()) onSave({ ...course, title: title.trim(), date, content, classId }) }}>
        <Field label="Titre"><input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. : Chapitre 3 : les dérivées" required /></Field>
        <Field label="Date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Contenu du cours"><textarea rows="10" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Écris ou colle tes notes ici…" /></Field>
        <ShareToggle klass={klass} value={classId} onChange={setClassId} />
        <button className="btn full">Enregistrer</button>
      </form>
    </Sheet>
  )
}
