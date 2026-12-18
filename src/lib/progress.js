import { INTERVALS, addDays, todayISO } from './dates.js'

// Avancement personnel de chaque fiche, même pour les fiches partagées par un camarade.
export const progressMap = (db) => {
  const m = new Map()
  for (const p of db.progress) m.set(p.cardId, p)
  return m
}

// Les fiches de la v0.1 gardaient box/due directement sur la fiche : on les reprend si besoin.
export const stateOf = (map, card) => map.get(card.id) || { box: card.box || 0, due: card.due || null }

export const isCardDue = (map, card) => {
  const { due } = stateOf(map, card)
  return !due || due <= todayISO()
}

export const answerCard = (map, card, knew, save) => {
  const cur = map.get(card.id)
  const box = knew ? Math.min(stateOf(map, card).box + 1, INTERVALS.length - 1) : 0
  save('progress', { ...(cur || {}), cardId: card.id, box, due: addDays(todayISO(), INTERVALS[box]), classId: null })
}
