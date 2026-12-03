import { useEffect } from 'react'
import { Minus, Plus } from 'lucide-react'
import { useSite } from '../context/SiteContext'

export function Spinner({ full, className = '' }) {
  const el = (
    <div
      className={`h-9 w-9 animate-spin rounded-full border-[3px] border-gold-200 border-t-gold-500 ${className}`}
      role="status"
      aria-label="جاري التحميل"
    />
  )
  return full ? <div className="grid min-h-[60vh] place-items-center">{el}</div> : el
}

export function useSeo(title, description) {
  useEffect(() => {
    const base = 'MK | Coffee & Nuts'
    document.title = title ? `${title} | MK` : base
    if (description) {
      let m = document.querySelector('meta[name="description"]')
      if (m) m.setAttribute('content', description)
    }
  }, [title, description])
}

export function Logo({ className = 'h-12 w-auto' }) {
  const { s } = useSite()
  return <img src={s('brand').logo_url || '/logo.png'} alt="MK Coffee & Nuts" className={className} />
}

export function QtyStepper({ value, onChange, size = 'md' }) {
  const s = size === 'sm' ? 'h-8 w-8' : 'h-11 w-11'
  return (
    <div className="inline-flex items-center rounded-full border border-cream-200 bg-white p-1">
      <button
        type="button"
        aria-label="زوّد"
        onClick={() => onChange(Math.min(99, value + 1))}
        className={`${s} grid place-items-center rounded-full text-espresso-600 transition hover:bg-gold-50 hover:text-gold-700`}
      >
        <Plus size={16} />
      </button>
      <span className="min-w-[2.25rem] text-center font-bold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label="قلّل"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
        className={`${s} grid place-items-center rounded-full text-espresso-600 transition hover:bg-gold-50 hover:text-gold-700 disabled:opacity-30`}
      >
        <Minus size={16} />
      </button>
    </div>
  )
}

export function WhatsAppIcon({ size = 22, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.05-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.5 9.5 0 0 1-4.84-1.33l-.35-.2-3.6.94.96-3.5-.23-.36a9.47 9.47 0 0 1-1.45-5.05c0-5.24 4.27-9.5 9.52-9.5 2.54 0 4.93 1 6.72 2.79a9.43 9.43 0 0 1 2.78 6.72c0 5.24-4.27 9.5-9.5 9.5m8.09-17.59A11.36 11.36 0 0 0 12.04.5C5.74.5.6 5.63.6 11.94c0 2.01.53 3.98 1.53 5.71L.5 23.5l5.98-1.57a11.4 11.4 0 0 0 5.56 1.42h.01c6.3 0 11.44-5.13 11.44-11.44 0-3.06-1.19-5.93-3.35-8.09" />
    </svg>
  )
}

export function FacebookIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.87.24-1.46 1.49-1.46h1.6V4.46A21 21 0 0 0 14.27 4.3c-2.31 0-3.9 1.41-3.9 4v2.2H7.8v3h2.57V21z" />
    </svg>
  )
}

export function InstagramIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function SectionHeading({ title, subtitle, action }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <span className="mb-2 block font-latin text-sm font-semibold uppercase tracking-[.25em] text-gold-500">MK</span>
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="mt-2 text-espresso-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <div className="card mx-auto flex max-w-lg flex-col items-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-5 grid h-20 w-20 place-items-center rounded-full bg-gold-50 text-gold-500">
          <Icon size={36} strokeWidth={1.5} />
        </div>
      )}
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      {text && <p className="mt-2 text-espresso-500">{text}</p>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  )
}
