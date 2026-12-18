import { useMemo, useState } from 'react'
import { answerCard, isCardDue, progressMap } from '../lib/progress.js'
import { Empty, PageHead } from '../ui.jsx'

const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1])

export default function Quiz({ db, save, deckId, setDeckId, go }) {
  const deck = db.decks.find((d) => d.id === deckId)
  const [allCards, setAllCards] = useState(false)
  // La liste est figée au début de la séance pour que les fiches ne disparaissent pas en cours de route.
  const [session, setSession] = useState(null)

  const pm = useMemo(() => progressMap(db), [db.progress])
  const pool = useMemo(() => {
    const inDeck = db.cards.filter((c) => !deckId || c.deckId === deckId)
    return allCards ? inDeck : inDeck.filter((c) => isCardDue(pm, c))
  }, [db.cards, deckId, allCards, pm])

  const start = () => setSession({ queue: shuffle(pool.map((c) => c.id)), i: 0, flipped: false, known: 0, again: 0 })

  if (!session) {
    return (
      <>
        <PageHead title="Quiz" />
        <section className="card">
          <h2>Que veux-tu réviser ?</h2>
          <label className="field">
            <span>Paquet</span>
            <select value={deckId || ''} onChange={(e) => setDeckId(e.target.value || null)}>
              <option value="">Tous les paquets</option>
              {db.decks.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
            </select>
          </label>
          <label className="toggle">
            <input type="checkbox" checked={allCards} onChange={(e) => setAllCards(e.target.checked)} />
            <span>Toutes les fiches, pas seulement celles à revoir</span>
          </label>
          <p className="muted">{pool.length} fiche{pool.length > 1 ? 's' : ''} dans cette séance.</p>
          <button className="btn full" disabled={!pool.length} onClick={start}>Commencer</button>
        </section>
        {!db.cards.length && <Empty title="Pas encore de fiches" text="Crée un paquet dans l'onglet Fiches pour pouvoir lancer un quiz."
          action={<button className="btn ghost" onClick={() => go('decks')}>Aller aux fiches</button>} />}
      </>
    )
  }

  const { queue, i, flipped } = session
  if (i >= queue.length) {
    return (
      <>
        <PageHead title="Séance terminée" />
        <section className="card center">
          <p className="big">{session.known} / {queue.length}</p>
          <p className="muted">fiches sues du premier coup{session.again ? ` · ${session.again} à revoir bientôt` : ''}</p>
          <button className="btn full" onClick={() => setSession(null)}>Terminer</button>
        </section>
      </>
    )
  }

  const card = db.cards.find((c) => c.id === queue[i])
  if (!card) {
    return (
      <section className="card center">
        <p className="muted">Cette fiche a été supprimée.</p>
        <button className="btn" onClick={() => setSession({ ...session, i: i + 1, flipped: false })}>Fiche suivante</button>
      </section>
    )
  }
  const cardDeck = deck || db.decks.find((d) => d.id === card.deckId)

  const answer = (knew) => {
    answerCard(pm, card, knew, save)
    setSession({ ...session, i: i + 1, flipped: false, known: session.known + (knew ? 1 : 0), again: session.again + (knew ? 0 : 1) })
  }

  return (
    <>
      <PageHead title={cardDeck ? cardDeck.title : 'Quiz'} />
      <p className="muted">Fiche {i + 1} sur {queue.length}</p>
      <div className="progress" aria-hidden="true"><span style={{ width: `${(i / queue.length) * 100}%` }} /></div>
      <button className={'flash' + (flipped ? ' flipped' : '')} onClick={() => setSession({ ...session, flipped: !flipped })}
        aria-label={flipped ? 'Voir la question' : 'Voir la réponse'}>
        <span className="flash-label">{flipped ? 'Réponse' : 'Question'}</span>
        <span className="flash-text pre">{flipped ? card.back : card.front}</span>
        <span className="muted small">Appuie pour retourner</span>
      </button>
      <div className="row gap">
        <button className="btn warn grow" onClick={() => answer(false)}>À revoir</button>
        <button className="btn grow" onClick={() => answer(true)}>Je savais</button>
      </div>
    </>
  )
}
