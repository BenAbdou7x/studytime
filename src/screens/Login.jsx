import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { Field, Logo } from '../ui.jsx'

const MESSAGES = {
  'Invalid login credentials': 'E-mail ou mot de passe incorrect.',
  'User already registered': 'Un compte existe déjà avec cet e-mail : utilise « Se connecter ».',
  'Email not confirmed': 'Ton e-mail n\u2019est pas encore confirmé. Ouvre le lien reçu par e-mail.',
  'email rate limit exceeded': 'Trop d\u2019e-mails envoyés pour le moment. Réessaie dans une heure.'
}
const friendly = (m) => {
  if (MESSAGES[m]) return MESSAGES[m]
  if (/at least 6 characters/i.test(m)) return 'Le mot de passe doit faire au moins 6 caractères.'
  return m
}

export default function Login() {
  const [mode, setMode] = useState('signin') // signin | signup
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr(''); setInfo('')
    const creds = { email: email.trim(), password }
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword(creds)
      if (error) setErr(friendly(error.message))
    } else {
      const { data, error } = await supabase.auth.signUp({ ...creds, options: { emailRedirectTo: window.location.href.split('#')[0] } })
      if (error) setErr(friendly(error.message))
      // Si la confirmation par e-mail est activée dans Supabase, il n'y a pas encore de session.
      else if (!data.session) setInfo('Compte créé. Ouvre le lien de confirmation reçu par e-mail, puis connecte-toi.')
    }
    setBusy(false)
  }

  const isUp = mode === 'signup'
  return (
    <main className="login">
      <Logo size={64} />
      <h1>StudyTime</h1>
      <p className="muted">Tes fiches, ton emploi du temps et tes cours, au même endroit.</p>
      <form className="card" onSubmit={submit}>
        <div className="seg" role="tablist" aria-label="Connexion ou inscription">
          <button type="button" role="tab" aria-selected={!isUp} className={!isUp ? 'on' : ''} onClick={() => { setMode('signin'); setErr('') }}>Se connecter</button>
          <button type="button" role="tab" aria-selected={isUp} className={isUp ? 'on' : ''} onClick={() => { setMode('signup'); setErr('') }}>Créer un compte</button>
        </div>
        <Field label="Adresse e-mail">
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="prenom@exemple.com" required />
        </Field>
        <Field label={isUp ? 'Choisis un mot de passe (6 caractères minimum)' : 'Mot de passe'}>
          <input type="password" autoComplete={isUp ? 'new-password' : 'current-password'} minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {err && <p className="error-text" role="alert">{err}</p>}
        {info && <p className="ok-text" role="status">{info}</p>}
        <button className="btn full" disabled={busy}>{busy ? 'Un instant…' : isUp ? 'Créer mon compte' : 'Se connecter'}</button>
      </form>
    </main>
  )
}
