import { useEffect, useState } from 'react'
import { cloudEnabled, supabase } from './lib/supabase.js'
import { useDB } from './lib/useDB.js'
import { Icon, Logo, Sheet } from './ui.jsx'
import Home from './screens/Home.jsx'
import Decks from './screens/Decks.jsx'
import Quiz from './screens/Quiz.jsx'
import Timetable from './screens/Timetable.jsx'
import Courses from './screens/Courses.jsx'
import Login from './screens/Login.jsx'
import ClassPanel from './ClassPanel.jsx'
import DataPanel from './DataPanel.jsx'
import { enableReminders, maybeNotify, remindersOn, remindersSupported } from './lib/reminders.js'

const TABS = [
  ['home', 'Accueil', 'home'],
  ['decks', 'Fiches', 'cards'],
  ['quiz', 'Quiz', 'quiz'],
  ['plan', 'Horaires', 'calendar'],
  ['courses', 'Cours', 'book']
]

export default function App() {
  const [session, setSession] = useState(undefined) // undefined = on vérifie encore
  useEffect(() => {
    if (!cloudEnabled) { setSession(null); return }
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <div className="splash"><Logo size={64} /></div>
  if (cloudEnabled && !session) return <Login />
  return <Main user={session?.user || null} />
}

function Main({ user }) {
  const { db, status, error, clearError, save, remove, me, isMine, authorOf, klass, members, classActions } = useDB(user)
  const [tab, setTab] = useState('home')
  const [quizDeck, setQuizDeck] = useState(null)
  const [account, setAccount] = useState(false)

  const go = (t) => { setTab(t); window.scrollTo(0, 0) }
  const startQuiz = (deckId) => { setQuizDeck(deckId); go('quiz') }
  const props = { db, save, remove, go, startQuiz, isMine, authorOf, klass }
  const [notif, setNotif] = useState(remindersOn())
  const marked = new Set(db.marks.map((m) => m.refId))
  const isDone = (t) => (isMine(t) ? t.done : marked.has(t.id))
  useEffect(() => { if (status === 'ready') maybeNotify(db, isDone) }, [status])

  return (
    <div className="app">
      <header className="top">
        <div className="brand"><Logo size={40} /><span>StudyTime</span></div>
        <button className="chip" onClick={() => setAccount(true)}>{klass ? klass.name : user ? 'Mon compte' : 'Mode local'}</button>
      </header>

      {error && (
        <div className="alert" role="alert">
          <span>Problème de synchronisation : {error}</span>
          <button className="icon-btn" onClick={clearError} aria-label="Fermer"><Icon name="close" size={18} /></button>
        </div>
      )}

      <main className="content">
        {status === 'loading' && <p className="muted">Chargement…</p>}
        {status === 'error' && <p className="error-text">Impossible de charger tes données. Vérifie ta connexion puis recharge la page.</p>}
        {status === 'ready' && (
          <div key={tab}>
            {tab === 'home' && <Home {...props} />}
            {tab === 'decks' && <Decks {...props} />}
            {tab === 'quiz' && <Quiz {...props} deckId={quizDeck} setDeckId={setQuizDeck} />}
            {tab === 'plan' && <Timetable {...props} />}
            {tab === 'courses' && <Courses {...props} />}
          </div>
        )}
      </main>

      <nav className="tabs" aria-label="Navigation principale">
        {TABS.map(([id, label, icon]) => (
          <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
            <Icon name={icon} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {account && (
        <Sheet title={klass ? klass.name : user ? 'Mon compte' : 'Mode local'} onClose={() => setAccount(false)}>
          {user ? (
            <>
              <p>Connecté avec <strong>{user.email}</strong>. Tes données sont sauvegardées en ligne et suivent ton compte sur tous tes appareils.</p>
              <ClassPanel klass={klass} members={members} me={me} actions={classActions} />
              <DataPanel db={db} save={save} isMine={isMine} />
              <Reminders on={notif} setOn={setNotif} />
              <button className="btn danger full" onClick={() => supabase.auth.signOut()}><Icon name="logout" size={18} /> Se déconnecter</button>
            </>
          ) : (
            <>
              <p>Tes données sont enregistrées uniquement sur cet appareil, dans ce navigateur. Les comptes et le partage avec ta classe arrivent dès que la base en ligne est branchée.</p>
              <DataPanel db={db} save={save} isMine={isMine} />
              <Reminders on={notif} setOn={setNotif} />
            </>
          )}
        </Sheet>
      )}
    </div>
  )
}

function Reminders({ on, setOn }) {
  const [msg, setMsg] = useState('')
  if (!remindersSupported()) return null
  return (
    <section className="panel">
      <h3>Rappels</h3>
      {on
        ? <p className="muted small">Activés : à l'ouverture de l'appli, une notification te rappelle tes devoirs du lendemain et tes fiches à revoir.</p>
        : <>
            <p className="muted small">Reçois un rappel pour tes devoirs du lendemain et tes fiches à revoir.</p>
            <button className="btn soft full" onClick={async () => {
              const r = await enableReminders()
              setOn(r === 'granted')
              if (r !== 'granted') setMsg('Les notifications sont bloquées. Autorise-les dans les réglages du navigateur. Sur iPhone, installe d\u2019abord l\u2019appli sur l\u2019écran d\u2019accueil.')
            }}>Activer les rappels</button>
            {msg && <p className="error-text">{msg}</p>}
          </>}
    </section>
  )
}
