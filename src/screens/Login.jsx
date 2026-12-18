import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { Field, Logo } from '../ui.jsx'

export default function Login() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState('idle') // idle | sending | sent | error
  const [msg, setMsg] = useState('')

  const send = async (e) => {
    e.preventDefault()
    setState('sending')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.href.split('#')[0] }
    })
    if (error) { setState('error'); setMsg(error.message) } else setState('sent')
  }

  return (
    <main className="login">
      <Logo size={64} />
      <h1>StudyTime</h1>
      <p className="muted">Tes fiches, ton emploi du temps et tes cours, au même endroit.</p>
      {state === 'sent' ? (
        <section className="card center">
          <h2>Regarde tes e-mails</h2>
          <p>On t'a envoyé un lien de connexion à <strong>{email}</strong>. Ouvre-le sur cet appareil pour te connecter.</p>
          <button className="btn ghost" onClick={() => setState('idle')}>Utiliser une autre adresse</button>
        </section>
      ) : (
        <form className="card" onSubmit={send}>
          <Field label="Ton adresse e-mail">
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="prenom@exemple.com" required />
          </Field>
          {state === 'error' && <p className="error-text">Impossible d'envoyer le lien : {msg}</p>}
          <button className="btn full" disabled={state === 'sending'}>{state === 'sending' ? 'Envoi…' : 'Recevoir un lien de connexion'}</button>
          <p className="muted small">Pas de mot de passe : tu reçois un lien par e-mail à chaque connexion.</p>
        </form>
      )}
    </main>
  )
}
