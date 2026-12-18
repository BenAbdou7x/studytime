import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { COLLECTIONS, classApi, engineFor, uid } from './store.js'

const empty = () => Object.fromEntries(COLLECTIONS.map((c) => [c, []]))

// Ce qu'il faut supprimer en même temps qu'un élément (ex. : un paquet emporte ses fiches).
const CHILDREN = {
  decks: [['cards', 'deckId']],
  subjects: [['courses', 'subjectId']]
}

export function useDB(user) {
  const [db, setDb] = useState(empty)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState(null)
  const [klass, setKlass] = useState(null)
  const [members, setMembers] = useState([])
  const engine = useRef(engineFor(user))
  const me = user?.id || null
  const fail = (e) => setError(e?.message || String(e))

  const load = useCallback(async (quiet) => {
    if (!quiet) setStatus('loading')
    try {
      if (user) {
        const k = await classApi.mine(user.id)
        setKlass(k)
        setMembers(k ? await classApi.members(k.id) : [])
      }
      setDb(await engine.current.loadAll())
      setStatus('ready')
    } catch (e) {
      fail(e)
      if (!quiet) setStatus('error')
    }
  }, [user?.id])

  useEffect(() => {
    engine.current = engineFor(user)
    load()
    if (!user) return
    // Récupère ce que les camarades ont partagé quand on revient sur l'appli.
    const onVisible = () => document.visibilityState === 'visible' && load(true)
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [user?.id])

  const save = useCallback((collection, item) => {
    const full = { ...item, id: item.id || uid() }
    if (me) full.owner = full.owner || me
    setDb((prev) => {
      const list = prev[collection]
      const exists = list.some((x) => x.id === full.id)
      const next = { ...prev, [collection]: exists ? list.map((x) => (x.id === full.id ? { ...x, ...full } : x)) : [...list, full] }
      engine.current.saveAll(next)
      return next
    })
    engine.current.upsert(collection, full).catch(fail)
    return full
  }, [me])

  const remove = useCallback((collection, id) => {
    const gone = {}
    setDb((prev) => {
      const next = { ...prev, [collection]: prev[collection].filter((x) => x.id !== id) }
      for (const [child, key] of CHILDREN[collection] || []) {
        gone[child] = prev[child].filter((x) => x[key] === id).map((x) => x.id)
        next[child] = prev[child].filter((x) => x[key] !== id)
      }
      engine.current.saveAll(next)
      return next
    })
    // Les suppressions en ligne sont lancées hors du calcul d'état (qui peut être rejoué).
    queueMicrotask(() => {
      for (const [child, ids] of Object.entries(gone)) if (ids.length) engine.current.remove(child, ids).catch(fail)
      engine.current.remove(collection, [id]).catch(fail)
    })
  }, [])

  const isMine = useCallback((item) => !item?.owner || !me || item.owner === me, [me])

  const names = useMemo(() => Object.fromEntries(members.map((m) => [m.user_id, m.display_name || 'Un camarade'])), [members])
  const authorOf = (item) => (isMine(item) ? null : names[item.owner] || 'Un camarade')

  const classActions = {
    create: async (name, myName) => { await classApi.create(name, myName); await load(true) },
    join: async (code, myName) => { await classApi.join(code, myName); await load(true) },
    leave: async () => { await classApi.leave(klass.id, me); await load() }
  }

  return {
    db, status, error, clearError: () => setError(null), save, remove,
    me, isMine, authorOf, klass, members, classActions, refresh: () => load(true)
  }
}
