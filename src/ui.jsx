import { useEffect, useRef, useState } from 'react'
import { PALETTE } from './lib/colors.js'

export function Logo({ size = 40 }) {
  return (
    <span className="logo" style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 6c3-1.6 6.3-1.4 9.5 1 3.2-2.4 6.5-2.6 9.5-1v12.5c-3-1.6-6.3-1.4-9.5 1-3.2-2.4-6.5-2.6-9.5-1z" />
        <path d="M12 7v12.5" />
      </svg>
      <span className="logo-badge">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#1A1B2E" strokeWidth="3" strokeLinecap="round"><path d="M12 6v6l4 2" /></svg>
      </span>
    </span>
  )
}

const ICONS = {
  home: <><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></>,
  cards: <><rect x="3" y="6" width="14" height="14" rx="2" /><path d="M7 3h12a2 2 0 0 1 2 2v12" /></>,
  quiz: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14" /><path d="M12 17.5h.01" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  book: <><path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z" /><path d="M4 17a3 3 0 0 1 3-3h11" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <><path d="M4 7h16M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16z" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
  check: <path d="M5 12l5 5 9-10" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  logout: <><path d="M15 4h4v16h-4" /><path d="M10 8l-4 4 4 4M6 12h10" /></>
}

export function Icon({ name, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}

export function Sheet({ title, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el?.showModal()
    return () => el?.close()
  }, [])
  return (
    <dialog ref={ref} className="sheet" onCancel={(e) => { e.preventDefault(); onClose() }} aria-label={title}>
      <div className="sheet-head">
        <h2>{title}</h2>
        <button className="icon-btn" onClick={onClose} aria-label="Fermer"><Icon name="close" /></button>
      </div>
      {children}
    </dialog>
  )
}

export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function ColorPicker({ value, onChange }) {
  return (
    <fieldset className="colors">
      <legend>Couleur</legend>
      {PALETTE.map((c) => (
        <button type="button" key={c} className={'swatch' + (c === value ? ' on' : '')} style={{ background: c }}
          onClick={() => onChange(c)} aria-label={'Couleur ' + c} aria-pressed={c === value} />
      ))}
    </fieldset>
  )
}

export function Empty({ title, text, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  )
}

export function PageHead({ title, action, onBack }) {
  return (
    <div className="page-head">
      {onBack && <button className="icon-btn" onClick={onBack} aria-label="Retour"><Icon name="back" /></button>}
      <h1>{title}</h1>
      {action}
    </div>
  )
}

// Suppression en deux appuis : le premier demande confirmation, le second supprime.
export function DeleteButton({ label, what, onConfirm, icon = false, className = 'btn danger full' }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed])
  const click = () => (armed ? onConfirm() : setArmed(true))
  if (icon) {
    return armed
      ? <button type="button" className="btn small danger" onClick={click}>Supprimer ?</button>
      : <button type="button" className="icon-btn subtle" onClick={click} aria-label={`Supprimer ${what}`}><Icon name="trash" size={18} /></button>
  }
  return <button type="button" className={className} onClick={click}>{armed ? 'Appuie encore pour confirmer' : label}</button>
}

export function ShareToggle({ klass, value, onChange }) {
  if (!klass) return null
  return (
    <label className="toggle share">
      <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked ? klass.id : null)} />
      <span>Partager avec la classe « {klass.name} »</span>
    </label>
  )
}

export function SharedBadge({ item, authorOf }) {
  const author = authorOf(item)
  if (author) return <span className="badge">Partagé par {author}</span>
  if (item.classId) return <span className="badge mine">Partagé avec la classe</span>
  return null
}
