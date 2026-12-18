export const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
export const DAYS_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

export const todayISO = () => new Date().toISOString().slice(0, 10)
// 0 = lundi … 6 = dimanche
export const weekday = (d = new Date()) => (d.getDay() + 6) % 7
export const addDays = (iso, n) => {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}
export const nowHHMM = () => new Date().toTimeString().slice(0, 5)

export const formatDue = (iso) => {
  if (!iso) return ''
  const diff = Math.round((new Date(iso + 'T12:00:00') - new Date(todayISO() + 'T12:00:00')) / 86400000)
  if (diff < 0) return 'En retard'
  if (diff === 0) return "Aujourd'hui"
  if (diff === 1) return 'Demain'
  if (diff < 7) return DAYS[weekday(new Date(iso + 'T12:00:00'))]
  return new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

// Répétition espacée (boîtes de Leitner) : plus tu connais une fiche, plus elle revient tard.
export const INTERVALS = [0, 1, 2, 4, 8, 16]
