import { addDays, todayISO } from './dates.js'
import { isCardDue, progressMap } from './progress.js'

// Rappels : une notification par jour au plus, à l'ouverture de l'appli.
// (Des rappels envoyés même appli fermée demanderont un petit serveur : prévu pour plus tard.)
const KEY = 'studytime:lastReminder'

export const remindersSupported = () => typeof window !== 'undefined' && 'Notification' in window
export const remindersOn = () => remindersSupported() && Notification.permission === 'granted'

export async function enableReminders() {
  if (!remindersSupported()) return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return 'denied'
  }
}

export function reminderText(db, isDone) {
  const limit = addDays(todayISO(), 1)
  const tasks = db.tasks.filter((t) => !isDone(t) && t.due && t.due <= limit)
  const pm = progressMap(db)
  const cards = db.cards.filter((c) => isCardDue(pm, c)).length
  const parts = []
  if (tasks.length) parts.push(`À rendre bientôt : ${tasks.map((t) => t.title).join(', ')}`)
  if (cards) parts.push(`${cards} fiche${cards > 1 ? 's' : ''} à réviser aujourd'hui`)
  return parts.join('. ')
}

export async function maybeNotify(db, isDone) {
  if (!remindersOn()) return
  try {
    if (localStorage.getItem(KEY) === todayISO()) return
    const body = reminderText(db, isDone)
    if (!body) return
    localStorage.setItem(KEY, todayISO())
    const opts = { body, icon: './icon-192.png', badge: './icon-192.png', tag: 'studytime-daily' }
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null
    if (reg) await reg.showNotification('StudyTime', opts)
    else new Notification('StudyTime', opts)
  } catch {
    // Notification refusée par le navigateur : on n'insiste pas.
  }
}
