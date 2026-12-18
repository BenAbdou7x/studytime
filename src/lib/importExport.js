import { PALETTE } from './colors.js'

// Format d'échange StudyTime (fichier .json) :
// {
//   "studytime": 1,
//   "subjects": [{ "name": "Maths", "color": "#4F46E5" }],
//   "courses":  [{ "subject": "Maths", "title": "Les dérivées", "date": "2026-12-01", "content": "…" }],
//   "decks":    [{ "title": "Dérivées", "subject": "Maths", "cards": [{ "front": "Question", "back": "Réponse" }] }]
// }

const norm = (s) => (s || '').trim().toLowerCase()
const str = (v, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '')
const list = (v) => (Array.isArray(v) ? v : [])

export function parseImport(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Ce fichier n\u2019est pas un fichier StudyTime valide.')
  }
  if (!data || typeof data !== 'object' || !('studytime' in data)) throw new Error('Ce fichier n\u2019est pas un fichier StudyTime.')
  const subjects = list(data.subjects).map((s) => ({ name: str(s?.name, 60).trim(), color: str(s?.color, 9) })).filter((s) => s.name)
  const courses = list(data.courses).map((c) => ({
    subject: str(c?.subject, 60).trim(), title: str(c?.title, 200).trim(), date: /^\d{4}-\d{2}-\d{2}$/.test(c?.date) ? c.date : '', content: str(c?.content)
  })).filter((c) => c.title)
  const decks = list(data.decks).map((d) => ({
    title: str(d?.title, 200).trim(), subject: str(d?.subject, 60).trim(), color: str(d?.color, 9),
    cards: list(d?.cards).map((k) => ({ front: str(k?.front, 2000).trim(), back: str(k?.back, 4000).trim() })).filter((k) => k.front && k.back)
  })).filter((d) => d.title)
  return { subjects, courses, decks }
}

export const summarize = ({ subjects, courses, decks }) => {
  const cards = decks.reduce((n, d) => n + d.cards.length, 0)
  return `${decks.length} paquet${decks.length > 1 ? 's' : ''} (${cards} fiche${cards > 1 ? 's' : ''}), ${courses.length} cours, ${subjects.length} matière${subjects.length > 1 ? 's' : ''}`
}

// Ajoute le contenu importé à mes données, sans rien écraser.
export function applyImport(parsed, db, save, isMine) {
  const mine = db.subjects.filter(isMine)
  const byName = new Map(mine.map((s) => [norm(s.name), s]))
  const color = (c, i) => (/^#[0-9a-f]{6}$/i.test(c) ? c : PALETTE[i % PALETTE.length])
  let i = mine.length
  const subjectFor = (name, c) => {
    if (!name) return null
    const key = norm(name)
    if (!byName.has(key)) byName.set(key, save('subjects', { name, color: color(c, i++) }))
    return byName.get(key)
  }
  for (const s of parsed.subjects) subjectFor(s.name, s.color)
  for (const c of parsed.courses) {
    const s = subjectFor(c.subject || 'Divers')
    save('courses', { title: c.title, date: c.date, content: c.content, subjectId: s.id, subjectName: s.name, subjectColor: s.color, classId: null })
  }
  for (const d of parsed.decks) {
    const s = subjectFor(d.subject)
    const deck = save('decks', { title: d.title, subjectId: s?.id || '', color: color(d.color || s?.color, i++), classId: null })
    for (const k of d.cards) save('cards', { front: k.front, back: k.back, deckId: deck.id, classId: null })
  }
}

export function exportData(db, isMine) {
  const subjects = db.subjects.filter(isMine)
  const nameOf = (id) => subjects.find((s) => s.id === id)?.name || ''
  const out = {
    studytime: 1,
    subjects: subjects.map((s) => ({ name: s.name, color: s.color })),
    courses: db.courses.filter(isMine).map((c) => ({ subject: nameOf(c.subjectId) || c.subjectName || '', title: c.title, date: c.date || '', content: c.content || '' })),
    decks: db.decks.filter(isMine).map((d) => ({
      title: d.title, subject: nameOf(d.subjectId), color: d.color,
      cards: db.cards.filter((k) => k.deckId === d.id).map((k) => ({ front: k.front, back: k.back }))
    }))
  }
  return JSON.stringify(out, null, 2)
}
