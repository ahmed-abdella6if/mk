import { useState } from 'react'
import { Lock } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Logo } from '../components/ui'

export default function Login({ setupOpen }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg({ err: true, text: 'البريد أو كلمة السر غلط' })
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) setMsg({ err: true, text: error.message })
      else if (!data.session) setMsg({ text: 'اتبعتلك رسالة تأكيد على البريد. أكّد الحساب وبعدين سجّل دخول.' })
    }
    setBusy(false)
  }

  return (
    <div className="grid min-h-screen place-items-center bg-[radial-gradient(ellipse_at_top,#F5EAD3,transparent_60%)] bg-cream p-4">
      <form onSubmit={submit} className="card w-full max-w-sm p-7 sm:p-8">
        <Logo className="mx-auto mb-3 h-20 w-auto" />
        <h1 className="text-center font-display text-2xl font-bold">{mode === 'login' ? 'دخول لوحة التحكم' : 'إنشاء حساب المدير'}</h1>
        <p className="mb-6 mt-1 text-center text-sm text-espresso-400">للمسؤولين فقط</p>
        <div className="space-y-4">
          <div>
            <label htmlFor="em" className="label">البريد الإلكتروني</label>
            <input id="em" type="email" dir="ltr" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
          </div>
          <div>
            <label htmlFor="pw" className="label">كلمة السر</label>
            <input id="pw" type="password" dir="ltr" required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
          </div>
        </div>
        {msg && <p className={`mt-4 rounded-xl p-3 text-sm font-bold ${msg.err ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>{msg.text}</p>}
        <button className="btn-gold mt-6 w-full" disabled={busy}>
          <Lock size={17} /> {busy ? 'لحظة...' : mode === 'login' ? 'دخول' : 'إنشاء الحساب'}
        </button>
        {setupOpen && (
          <button type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')} className="mt-4 w-full text-center text-sm font-bold text-gold-700 hover:underline">
            {mode === 'login' ? 'أول مرة؟ أنشئ حساب المدير' : 'عندي حساب بالفعل'}
          </button>
        )}
      </form>
    </div>
  )
}
