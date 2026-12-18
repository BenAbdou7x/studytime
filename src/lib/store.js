// Couche de données : une seule interface, deux moteurs.
// - mode local  : localStorage (aucun compte, données sur l'appareil)
// - mode compte : Supabase (voir supabase/schema.sql), avec partage par classe
import { supabase } from './supabase.js'

// progress : avancement personnel du quiz sur chaque fiche (même partagée)
// marks    : devoirs partagés que j'ai cochés comme faits
export const COLLECTIONS = ['subjects', 'courses', 'decks', 'cards', 'slots', 'tasks', 'progress', 'marks']

export const uid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
      })

const LS_KEY = 'studytime:v1'
const emptyDB = () => Object.fromEntries(COLLECTIONS.map((c) => [c, []]))

const localEngine = {
  async loadAll() {
    try {
      const raw = JSON.parse(localStorage.getItem(LS_KEY) || '{}')
      return Object.fromEntries(COLLECTIONS.map((c) => [c, raw[c] || []]))
    } catch {
      return emptyDB()
    }
  },
  async saveAll(db) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(db))
    } catch {
      // Stockage indisponible (navigation privée, aperçu intégré…) : l'appli marche quand même, sans mémoire.
    }
  },
  async upsert() {},
  async remove() {}
}

const cloudEngine = (userId) => ({
  async loadAll() {
    const { data, error } = await supabase.from('items').select('id, collection, data, user_id, class_id')
    if (error) throw error
    const db = emptyDB()
    for (const row of data) {
      if (db[row.collection]) db[row.collection].push({ ...row.data, id: row.id, owner: row.user_id, classId: row.class_id })
    }
    return db
  },
  async saveAll() {},
  async upsert(collection, item) {
    const { id, owner, classId, ...data } = item
    const { error } = await supabase.from('items').upsert({
      id, user_id: userId, collection, data, class_id: classId || null, updated_at: new Date().toISOString()
    })
    if (error) throw error
  },
  async remove(collection, ids) {
    const { error } = await supabase.from('items').delete().in('id', ids)
    if (error) throw error
  }
})

export const engineFor = (user) => (user ? cloudEngine(user.id) : localEngine)

// ─── Classe ──────────────────────────────────────────────────────────────
const friendly = (error) => {
  const m = error?.message || String(error)
  if (m.includes('Code de classe inconnu')) return 'Ce code de classe n\u2019existe pas. Vérifie-le auprès de ton camarade.'
  return m
}

export const classApi = {
  async mine(userId) {
    const { data, error } = await supabase
      .from('class_members').select('class_id, classes(id, name, code, created_by)')
      .eq('user_id', userId).order('joined_at').limit(1)
    if (error) throw error
    return data[0]?.classes || null
  },
  async members(classId) {
    const { data, error } = await supabase.from('class_members').select('user_id, display_name').eq('class_id', classId)
    if (error) throw error
    return data
  },
  async create(name, myName) {
    const { data, error } = await supabase.rpc('create_class', { class_name: name, my_name: myName })
    if (error) throw new Error(friendly(error))
    return data
  },
  async join(code, myName) {
    const { data, error } = await supabase.rpc('join_class', { class_code: code, my_name: myName })
    if (error) throw new Error(friendly(error))
    return data
  },
  async leave(classId, userId) {
    // Mes éléments partagés redeviennent privés avant de partir.
    await supabase.from('items').update({ class_id: null }).eq('class_id', classId).eq('user_id', userId)
    const { error } = await supabase.from('class_members').delete().eq('class_id', classId).eq('user_id', userId)
    if (error) throw error
  }
}
