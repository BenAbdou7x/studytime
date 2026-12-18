import { useState } from 'react'
import { PALETTE } from '../lib/colors.js'
import { isCardDue, progressMap } from '../lib/progress.js'
import Packs from '../Packs.jsx'
import { ColorPicker, DeleteButton, Empty, Field, Icon, PageHead, ShareToggle, SharedBadge, Sheet } from '../ui.jsx'

export default function Decks({ db, save, remove, startQuiz, isMine, authorOf, klass }) {
  const pm = progressMap(db)
  const [openId, setOpenId] = useState(null)
  const [editing, setEditing] = useState(null) // paquet en cours de création/modification
  const deck = db.decks.find((d) => d.id === openId)

  const saveDeck = (d) => {
    const saved = save('decks', d)
    // Les fiches suivent le partage de leur paquet.
    for (const c of db.cards) if (c.deckId === saved.id && (c.classId || null) !== (saved.classId || null)) save('cards', { ...c, classId: saved.classId || null })
    return saved
  }
  const shared = { isMine, authorOf, klass, saveDeck }

  if (deck) return <DeckDetail {...shared} deck={deck} db={db} save={save} remove={remove} startQuiz={startQuiz}
    onBack={() => setOpenId(null)} onEdit={() => setEditing(deck)} editing={editing} setEditing={setEditing} />

  return (
    <>
      <PageHead title="Fiches" action={<button className="btn" onClick={() => setEditing({})}><Icon name="plus" size={18} /> Nouveau paquet</button>} />
      <Packs db={db} save={save} isMine={isMine} />
      {db.decks.length === 0 && <Empty title="Aucun paquet de fiches" text="Un paquet regroupe des fiches question/réponse sur un même thème, par exemple « Maths : dérivées »." />}
      <div className="list">
        {db.decks.map((d) => {
          const cards = db.cards.filter((c) => c.deckId === d.id)
          const due = cards.filter((c) => isCardDue(pm, c)).length
          return (
            <div key={d.id} className="card item">
              <span className="stripe" style={{ background: d.color }} />
              <button className="grow link-btn" onClick={() => setOpenId(d.id)}>
                <span className="strong">{d.title}</span>
                <span className="muted small">{cards.length} fiche{cards.length > 1 ? 's' : ''}{due ? ` · ${due} à revoir` : ''}</span>
                <SharedBadge item={d} authorOf={authorOf} />
              </button>
              <button className="btn soft" disabled={!cards.length} onClick={() => startQuiz(d.id)}>Réviser</button>
            </div>
          )
        })}
      </div>
      {editing && <DeckForm deck={editing} klass={klass} subjects={db.subjects.filter(isMine)} onClose={() => setEditing(null)}
        onSave={(d) => { const saved = saveDeck(d); setEditing(null); if (!d.id) setOpenId(saved.id) }} />}
    </>
  )
}

function DeckDetail({ deck, db, save, remove, startQuiz, onBack, onEdit, editing, setEditing, isMine, authorOf, klass, saveDeck }) {
  const mine = isMine(deck)
  const [card, setCard] = useState(null)
  const cards = db.cards.filter((c) => c.deckId === deck.id)
  const subject = db.subjects.find((s) => s.id === deck.subjectId)
  return (
    <>
      <PageHead title={deck.title} onBack={onBack}
        action={mine && <button className="icon-btn" onClick={onEdit} aria-label="Modifier le paquet"><Icon name="edit" /></button>} />
      {subject && <p className="muted">Matière : {subject.name}</p>}
      <SharedBadge item={deck} authorOf={authorOf} />
      <div className="row wrap gap">
        {mine && <button className="btn" onClick={() => setCard({})}><Icon name="plus" size={18} /> Ajouter une fiche</button>}
        <button className="btn ghost" disabled={!cards.length} onClick={() => startQuiz(deck.id)}>Réviser ce paquet</button>
      </div>
      {cards.length === 0 && <Empty title="Paquet vide" text={mine ? "Ajoute ta première fiche : une question d'un côté, la réponse de l'autre." : 'Ce paquet ne contient pas encore de fiches.'} />}
      <div className="list">
        {cards.map((c) => (
          <div key={c.id} className="card item top">
            <button className="grow link-btn" onClick={() => mine && setCard(c)}>
              <span className="strong">{c.front}</span>
              <span className="muted small pre">{c.back}</span>
            </button>
            {mine && <DeleteButton icon what="la fiche" onConfirm={() => remove('cards', c.id)} />}
          </div>
        ))}
      </div>
      {card && <CardForm card={card} onClose={() => setCard(null)} onSave={(c, again) => {
        save('cards', { ...c, deckId: deck.id, classId: deck.classId || null })
        setCard(again ? {} : null)
      }} />}
      {editing && <DeckForm deck={editing} klass={klass} subjects={db.subjects.filter(isMine)} onClose={() => setEditing(null)}
        onDelete={() => { remove('decks', deck.id); setEditing(null); onBack() }}
        onSave={(d) => { saveDeck(d); setEditing(null) }} />}
    </>
  )
}

function DeckForm({ deck, subjects, klass, onClose, onSave, onDelete }) {
  const [classId, setClassId] = useState(deck.classId || null)
  const [title, setTitle] = useState(deck.title || '')
  const [subjectId, setSubjectId] = useState(deck.subjectId || '')
  const [color, setColor] = useState(deck.color || PALETTE[0])
  return (
    <Sheet title={deck.id ? 'Modifier le paquet' : 'Nouveau paquet'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (title.trim()) onSave({ ...deck, title: title.trim(), subjectId, color, classId }) }}>
        <Field label="Nom du paquet"><input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. : Physique : mécanique" required /></Field>
        <Field label="Matière (facultatif)">
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">Aucune</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <ColorPicker value={color} onChange={setColor} />
        <ShareToggle klass={klass} value={classId} onChange={setClassId} />
        <button className="btn full">Enregistrer</button>
        {onDelete && <DeleteButton label="Supprimer le paquet et ses fiches" onConfirm={onDelete} />}
      </form>
    </Sheet>
  )
}

function CardForm({ card, onClose, onSave }) {
  const [front, setFront] = useState(card.front || '')
  const [back, setBack] = useState(card.back || '')
  const submit = (again) => {
    if (!front.trim() || !back.trim()) return
    onSave({ ...card, front: front.trim(), back: back.trim() }, again)
    if (again) { setFront(''); setBack('') }
  }
  return (
    <Sheet title={card.id ? 'Modifier la fiche' : 'Nouvelle fiche'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); submit(false) }}>
        <Field label="Question (recto)"><textarea autoFocus rows="3" value={front} onChange={(e) => setFront(e.target.value)} required /></Field>
        <Field label="Réponse (verso)"><textarea rows="4" value={back} onChange={(e) => setBack(e.target.value)} required /></Field>
        <button className="btn full">Enregistrer</button>
        {!card.id && <button type="button" className="btn ghost full" onClick={() => submit(true)}>Enregistrer et ajouter une autre</button>}
      </form>
    </Sheet>
  )
}
