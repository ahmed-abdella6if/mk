import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, BellOff, BellRing, CheckCircle2, Smartphone, Volume2, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useSite } from '../context/SiteContext'
import { egp } from '../lib/format'
import { Panel } from './kit'

/* ---------------- helpers ---------------- */
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

function b64ToBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

async function registration() {
  return (await navigator.serviceWorker.getRegistration('/')) || navigator.serviceWorker.register('/sw.js', { scope: '/' })
}

/** Short pleasant 3-note chime, generated (no audio file needed). */
let audioCtx
export function playChime() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)()
    if (audioCtx.state === 'suspended') audioCtx.resume()
    const t0 = audioCtx.currentTime
    ;[880, 1174.66, 1567.98].forEach((f, i) => {
      const o = audioCtx.createOscillator()
      const g = audioCtx.createGain()
      o.type = 'sine'
      o.frequency.value = f
      const t = t0 + i * 0.16
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55)
      o.connect(g).connect(audioCtx.destination)
      o.start(t)
      o.stop(t + 0.6)
    })
  } catch {
    /* audio not available */
  }
}

// Browsers only allow sound after the user has interacted with the page once
if (typeof window !== 'undefined') {
  const unlock = () => {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)()
      audioCtx.resume()
    } catch {
      /* ignore */
    }
  }
  window.addEventListener('pointerdown', unlock, { once: true })
  window.addEventListener('keydown', unlock, { once: true })
}

/* ---------------- push status hook ---------------- */
export function usePush() {
  const { s } = useSite()
  const vapid = s('push').vapid_public_key
  const [state, setState] = useState('loading') // loading | unsupported | ios-install | denied | off | on
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!pushSupported()) return setState(isIOS() && !isStandalone() ? 'ios-install' : 'unsupported')
    if (Notification.permission === 'denied') return setState('denied')
    const reg = await navigator.serviceWorker.getRegistration('/')
    const sub = reg && (await reg.pushManager.getSubscription())
    setState(sub ? 'on' : 'off')
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const enable = async () => {
    setBusy(true)
    setError('')
    try {
      if (!vapid) throw new Error('مفتاح الإشعارات مش موجود في الإعدادات')
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') {
        setState(perm === 'denied' ? 'denied' : 'off')
        return
      }
      const reg = await registration()
      await navigator.serviceWorker.ready
      let sub = await reg.pushManager.getSubscription()
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(vapid) })
      const j = sub.toJSON()
      const { error: e } = await supabase
        .from('push_subscriptions')
        .upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_agent: navigator.userAgent.slice(0, 250) }, { onConflict: 'endpoint' })
      if (e) throw e
      setState('on')
    } catch (e) {
      setError(e.message || 'حصلت مشكلة')
    } finally {
      setBusy(false)
    }
  }

  const disable = async () => {
    setBusy(true)
    try {
      const reg = await navigator.serviceWorker.getRegistration('/')
      const sub = reg && (await reg.pushManager.getSubscription())
      if (sub) {
        await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
        await sub.unsubscribe()
      }
      setState('off')
    } finally {
      setBusy(false)
    }
  }

  const test = async () => {
    setError('')
    const { error: e } = await supabase.rpc('send_test_push')
    if (e) setError(e.message)
  }

  return { state, busy, error, enable, disable, test }
}

/* ---------------- settings panel ---------------- */
export function NotificationsPanel({ compact }) {
  const { state, busy, error, enable, disable, test } = usePush()
  const [devices, setDevices] = useState(null)
  const [tested, setTested] = useState(false)

  useEffect(() => {
    if (compact) return
    supabase.from('push_subscriptions').select('id, user_agent, created_at').order('created_at').then(({ data }) => setDevices(data || []))
  }, [state, compact])

  if (compact && (state === 'on' || state === 'loading')) return null

  if (compact)
    return (
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-gold-200 bg-gold-50 p-4">
        <BellRing className="shrink-0 text-gold-600" />
        <p className="flex-1 text-sm font-bold text-espresso-600">فعّل إشعارات الطلبات الجديدة على الجهاز ده علشان يوصلك صوت حتى لو الموقع مقفول.</p>
        <Link to="/admin/notifications" className="btn-gold px-5 py-2 text-sm">تفعيل الإشعارات</Link>
      </div>
    )

  return (
    <div className="space-y-6">
      <Panel title="إشعارات الطلبات على الجهاز ده">
        {state === 'loading' && <p className="text-espresso-400">لحظة...</p>}
        {state === 'on' && (
          <div className="space-y-4">
            <p className="flex items-center gap-2 font-bold text-emerald-700"><CheckCircle2 size={20} /> الإشعارات شغالة على الجهاز ده</p>
            <div className="flex flex-wrap gap-2">
              <button
                className="btn-gold px-5 py-2.5"
                onClick={async () => {
                  await test()
                  setTested(true)
                }}
              >
                <Bell size={18} /> ابعت إشعار تجريبي
              </button>
              <button className="btn-ghost" onClick={disable} disabled={busy}><BellOff size={18} /> إيقاف على الجهاز ده</button>
            </div>
            {tested && <p className="text-sm text-espresso-500">لو مجالكش إشعار خلال ثواني، راجع الخطوات تحت.</p>}
          </div>
        )}
        {state === 'off' && (
          <div className="space-y-3">
            <p className="text-espresso-500">لما تفعّل، هيوصلك إشعار بصوت مع كل طلب جديد، حتى لو الموقع مقفول.</p>
            <button className="btn-gold" onClick={enable} disabled={busy}><BellRing size={18} /> {busy ? 'لحظة...' : 'فعّل الإشعارات'}</button>
          </div>
        )}
        {state === 'denied' && (
          <p className="rounded-xl bg-rose-50 p-4 text-sm font-bold text-rose-700">
            الإشعارات مقفولة للموقع ده من إعدادات المتصفح. افتح إعدادات الموقع (علامة القفل جنب اللينك) ← الإشعارات ← سماح، وبعدين ارجع هنا.
          </p>
        )}
        {state === 'ios-install' && (
          <div className="rounded-xl bg-gold-50 p-4 text-sm leading-loose">
            <p className="mb-1 flex items-center gap-2 font-bold"><Smartphone size={18} /> على الآيفون لازم تضيف لوحة التحكم للشاشة الرئيسية الأول:</p>
            <ol className="list-decimal ps-5">
              <li>افتح الصفحة دي في Safari.</li>
              <li>اضغط زرار المشاركة ⬆️ ← «إضافة إلى الشاشة الرئيسية».</li>
              <li>افتح «MK Admin» من الشاشة الرئيسية، سجّل دخول، وارجع للصفحة دي واضغط «فعّل الإشعارات».</li>
            </ol>
          </div>
        )}
        {state === 'unsupported' && <p className="text-sm text-rose-700">المتصفح ده مش بيدعم الإشعارات. استخدم Chrome أو Edge.</p>}
        {error && <p className="mt-3 text-sm font-bold text-rose-600">{error}</p>}
      </Panel>

      <Panel title="الأجهزة المفعّل عليها الإشعارات">
        {!devices ? null : devices.length === 0 ? (
          <p className="text-espresso-400">لسه مفيش أجهزة.</p>
        ) : (
          <ul className="divide-y divide-cream-200 text-sm">
            {devices.map((d) => (
              <li key={d.id} className="py-2">
                <span className="font-bold">{deviceName(d.user_agent)}</span>
                <span className="ms-2 text-espresso-400">من {new Date(d.created_at).toLocaleDateString('ar-EG')}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-espresso-400">فعّل على كل جهاز عايز يوصله الإشعار (موبايلك، اللابتوب...).</p>
      </Panel>

      <Panel title="علشان الصوت يشتغل صح">
        <ul className="list-disc space-y-2 ps-5 text-sm leading-relaxed text-espresso-600">
          <li><b>أندرويد:</b> الإعدادات ← التطبيقات ← Chrome ← الإشعارات ← تأكد إن إشعارات الموقع شغالة والصوت مفعّل. وخلي وضع «عدم الإزعاج» مقفول.</li>
          <li><b>آيفون:</b> الإعدادات ← الإشعارات ← MK Admin ← السماح بالإشعارات + الأصوات.</li>
          <li><b>ويندوز:</b> الإعدادات ← النظام ← الإشعارات ← Chrome/Edge ← شغّل الإشعارات و«تشغيل صوت».</li>
          <li><b>ماك:</b> System Settings ← Notifications ← Chrome ← Allow + Play sound.</li>
          <li>متمسحش بيانات الموقع من المتصفح، علشان ده بيلغي الاشتراك (ساعتها فعّل تاني من هنا).</li>
        </ul>
      </Panel>
    </div>
  )
}

function deviceName(ua = '') {
  const os = /Android/i.test(ua) ? 'أندرويد' : /iPhone|iPad/i.test(ua) ? 'آيفون' : /Windows/i.test(ua) ? 'ويندوز' : /Mac/i.test(ua) ? 'ماك' : 'جهاز'
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : ''
  return `${os} ${br}`.trim()
}

/* ---------------- live alert while the dashboard is open ---------------- */
export function NewOrderAlerts() {
  const [alerts, setAlerts] = useState([])
  const seen = useRef(new Set())

  useEffect(() => {
    const ch = supabase
      .channel('admin-new-orders')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, async (payload) => {
        const o = payload.new
        // place_order() sets the total right after creating the order: that is the "new order" moment
        if (!o || seen.current.has(o.id) || o.status !== 'pending' || Number(o.total) <= 0) return
        if (Date.now() - new Date(o.created_at).getTime() > 60_000) return
        seen.current.add(o.id)
        playChime()
        setAlerts((a) => [...a, o])
        window.dispatchEvent(new CustomEvent('mk:new-order', { detail: o }))
      })
      .subscribe()
    return () => {
      supabase.removeChannel(ch)
    }
  }, [])

  if (!alerts.length) return null
  return (
    <div className="fixed inset-x-3 top-16 z-50 mx-auto max-w-sm space-y-2 sm:inset-x-auto sm:end-6 lg:top-6">
      {alerts.slice(-3).map((o) => (
        <div key={o.id} className="flex animate-fadeUp items-center gap-3 rounded-2xl bg-espresso p-4 text-white shadow-lift ring-2 ring-gold-400">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold-500"><Volume2 size={20} /></span>
          <Link to={`/admin/orders/${o.id}`} onClick={() => setAlerts((a) => a.filter((x) => x.id !== o.id))} className="min-w-0 flex-1">
            <p className="font-bold">طلب جديد <span dir="ltr">#{o.order_number}</span></p>
            <p className="truncate text-sm text-cream-200">{o.customer_name} — {egp(o.total)}</p>
          </Link>
          <button onClick={() => setAlerts((a) => a.filter((x) => x.id !== o.id))} aria-label="إغلاق" className="text-cream-200/70 hover:text-white"><X size={18} /></button>
        </div>
      ))}
    </div>
  )
}
