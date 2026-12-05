import { useRef, useState } from 'react'
import { ImagePlus, Loader2, X, ArrowUp, ArrowDown } from 'lucide-react'
import { uploadImage } from '../lib/api'

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>
        {subtitle && <p className="text-sm text-espresso-400">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

export function Panel({ title, children, className = '', actions }) {
  return (
    <section className={`rounded-2xl border border-cream-200 bg-white p-4 sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h2 className="font-display text-lg font-bold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

export function Field({ label, hint, children, className = '' }) {
  return (
    <div className={className}>
      {label && <label className="label">{label}</label>}
      {children}
      {hint && <p className="mt-1 text-xs text-espresso-400">{hint}</p>}
    </div>
  )
}

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <label className={`inline-flex cursor-pointer select-none items-center gap-2.5 ${disabled ? 'opacity-50' : ''}`}>
      <button
        type="button"
        role="switch"
        aria-checked={!!checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-gold-500' : 'bg-cream-200'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'start-[1.375rem]' : 'start-0.5'}`} />
      </button>
      {label && <span className="text-sm font-bold text-espresso-600">{label}</span>}
    </label>
  )
}

/** Single image: upload to Supabase Storage or paste a URL. */
export function ImageField({ value, onChange, folder = 'uploads', label = 'الصورة' }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const ref = useRef()
  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 8 * 1024 * 1024) return setErr('الصورة أكبر من 8 ميجا')
    setBusy(true)
    setErr('')
    try {
      onChange(await uploadImage(file, folder))
    } catch (x) {
      setErr(x.message)
    }
    setBusy(false)
  }
  return (
    <Field label={label}>
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => ref.current.click()}
          className="relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-dashed border-cream-200 bg-cream-100/50 text-espresso-400 hover:border-gold-400"
        >
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus />}
          {busy && <span className="absolute inset-0 grid place-items-center bg-white/70"><Loader2 className="animate-spin" /></span>}
        </button>
        <div className="min-w-0 flex-1 space-y-2">
          <button type="button" className="btn-outline px-4 py-2 text-sm" onClick={() => ref.current.click()} disabled={busy}>
            {busy ? 'جاري الرفع...' : 'ارفع صورة'}
          </button>
          <input className="input py-2 text-sm" dir="ltr" placeholder="أو الصق لينك الصورة" value={value || ''} onChange={(e) => onChange(e.target.value)} />
          {err && <p className="text-xs text-rose-600">{err}</p>}
        </div>
      </div>
      <input ref={ref} type="file" accept="image/*" hidden onChange={pick} />
    </Field>
  )
}

/** Multiple images with ordering. value: [{id?, url, alt}] */
export function GalleryField({ value, onChange, folder = 'products' }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const ref = useRef()
  const pick = async (e) => {
    const files = [...(e.target.files || [])]
    e.target.value = ''
    if (!files.length) return
    setBusy(true)
    setErr('')
    const out = []
    for (const f of files) {
      try {
        if (f.size > 8 * 1024 * 1024) throw new Error(`${f.name}: أكبر من 8 ميجا`)
        out.push({ url: await uploadImage(f, folder), alt: '' })
      } catch (x) {
        setErr(x.message)
      }
    }
    onChange([...value, ...out])
    setBusy(false)
  }
  const move = (i, d) => {
    const n = [...value]
    const j = i + d
    if (j < 0 || j >= n.length) return
    ;[n[i], n[j]] = [n[j], n[i]]
    onChange(n)
  }
  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {value.map((im, i) => (
          <div key={im.id || im.url} className="group relative overflow-hidden rounded-xl border border-cream-200">
            <img src={im.url} alt="" className="aspect-square w-full object-cover" />
            {i === 0 && <span className="chip absolute start-1 top-1 bg-gold-500 text-white">الرئيسية</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-espresso/60 p-1">
              <div className="flex">
                <button type="button" onClick={() => move(i, -1)} className="grid h-7 w-7 place-items-center text-white" aria-label="قبل"><ArrowUp size={15} /></button>
                <button type="button" onClick={() => move(i, 1)} className="grid h-7 w-7 place-items-center text-white" aria-label="بعد"><ArrowDown size={15} /></button>
              </div>
              <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} className="grid h-7 w-7 place-items-center text-rose-200" aria-label="حذف"><X size={16} /></button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => ref.current.click()}
          disabled={busy}
          className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-cream-200 text-espresso-400 hover:border-gold-400 hover:text-gold-600"
        >
          {busy ? <Loader2 className="animate-spin" /> : <span className="text-center text-sm font-bold"><ImagePlus className="mx-auto mb-1" />ضيف صور</span>}
        </button>
      </div>
      {err && <p className="mt-2 text-xs text-rose-600">{err}</p>}
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={pick} />
    </div>
  )
}

export function SaveBar({ saving, saved, error, onSave, label = 'حفظ التغييرات' }) {
  return (
    <div className="sticky bottom-16 z-10 -mx-4 mt-6 lg:bottom-0 flex items-center justify-end gap-3 border-t border-cream-200 bg-cream/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
      {error && <span className="text-sm font-bold text-rose-600">{error}</span>}
      {saved && !error && <span className="text-sm font-bold text-emerald-600">اتحفظ ✓</span>}
      <button type="button" onClick={onSave} disabled={saving} className="btn-gold px-8">
        {saving ? 'جاري الحفظ...' : label}
      </button>
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-cream p-5 shadow-lift sm:rounded-3xl sm:p-6 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">{title}</h2>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-cream-200" aria-label="إغلاق"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

/** Small hook for save state */
export function useSaver() {
  const [state, setState] = useState({ saving: false, saved: false, error: '' })
  const run = async (fn) => {
    setState({ saving: true, saved: false, error: '' })
    try {
      await fn()
      setState({ saving: false, saved: true, error: '' })
      setTimeout(() => setState((s) => ({ ...s, saved: false })), 2500)
      return true
    } catch (e) {
      setState({ saving: false, saved: false, error: e.message || 'حصل خطأ' })
      return false
    }
  }
  return [state, run]
}

/** Throws if a supabase response has an error. */
export const must = ({ data, error }) => {
  if (error) throw error
  return data
}
