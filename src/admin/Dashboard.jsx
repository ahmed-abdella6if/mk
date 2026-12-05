import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, CheckCircle2, Package, ShoppingCart, Wallet } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { egp, formatDate, num, statusMeta } from '../lib/format'
import { Spinner } from '../components/ui'
import { PageHeader, Panel } from './kit'
import { WhatsAppButton } from './OrderDetail'
import { NotificationsPanel } from './notifications'

function Stat({ icon: Icon, label, value, tone = 'gold' }) {
  const tones = {
    gold: 'bg-gold-50 text-gold-600',
    amber: 'bg-amber-50 text-amber-600',
    green: 'bg-emerald-50 text-emerald-600',
    dark: 'bg-espresso text-gold-300',
  }
  return (
    <div className="rounded-2xl border border-cream-200 bg-white p-4 sm:p-5">
      <div className={`mb-2 grid h-10 w-10 place-items-center rounded-xl sm:mb-3 sm:h-11 sm:w-11 ${tones[tone]}`}><Icon size={20} /></div>
      <p className="text-xs text-espresso-400 sm:text-sm">{label}</p>
      <p className="mt-0.5 break-words font-display text-xl font-bold leading-tight sm:text-2xl">{value}</p>
    </div>
  )
}

function SalesChart({ data }) {
  const max = Math.max(1, ...data.map((d) => Number(d.revenue)))
  return (
    <div>
      <div className="flex h-48 items-end gap-1.5 sm:gap-2" role="img" aria-label="المبيعات آخر 14 يوم">
        {data.map((d) => {
          const h = (Number(d.revenue) / max) * 100
          return (
            <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end">
              <div
                className="rounded-t-md bg-gold-400 transition group-hover:bg-gold-600"
                style={{ height: `${Math.max(h, Number(d.revenue) > 0 ? 4 : 1.5)}%` }}
              />
              <div className="pointer-events-none absolute bottom-full start-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-espresso px-2 py-1 text-xs text-white group-hover:block">
                {egp(d.revenue)} • {d.orders} طلب
              </div>
            </div>
          )
        })}
      </div>
      <div className="mt-2 flex gap-1.5 text-[10px] text-espresso-400 sm:gap-2">
        {data.map((d, i) => (
          <span key={d.day} className="flex-1 text-center">{i % 2 === 0 ? new Date(d.day).getDate() : ''}</span>
        ))}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState(null)
  useEffect(() => {
    const load = () => {
      supabase.rpc('admin_stats', { p_days: 14 }).then(({ data }) => setStats(data))
      supabase
        .from('orders')
        .select('*, order_items(product_name,weight_grams,quantity,line_total,bundle_contents)')
        .order('created_at', { ascending: false })
        .limit(8)
        .then(({ data }) => setRecent(data || []))
    }
    load()
    window.addEventListener('mk:new-order', load)
    return () => window.removeEventListener('mk:new-order', load)
  }, [])

  if (!stats) return <Spinner full />

  return (
    <div>
      <PageHeader title="أهلاً بيك 👋" subtitle="نظرة سريعة على متجر MK" />
      <NotificationsPanel compact />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <Stat icon={ShoppingCart} label="إجمالي الطلبات" value={num(stats.total_orders)} />
        <Stat icon={Wallet} label="إجمالي الإيرادات" value={egp(stats.total_revenue)} tone="dark" />
        <Stat icon={Clock} label="طلبات قيد الانتظار" value={num(stats.pending_orders)} tone="amber" />
        <Stat icon={CheckCircle2} label="طلبات اتوصّلت" value={num(stats.completed_orders)} tone="green" />
        <Stat icon={Package} label="عدد المنتجات" value={num(stats.total_products)} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <Panel title="المبيعات آخر 14 يوم" className="xl:col-span-2">
          <SalesChart data={stats.sales || []} />
          <p className="mt-3 text-sm text-espresso-400">
            إجمالي الفترة: <b className="text-espresso">{egp((stats.sales || []).reduce((s, d) => s + Number(d.revenue), 0))}</b>
          </p>
        </Panel>
        <Panel title="أحدث الطلبات" className="xl:col-span-3" actions={<Link to="/admin/orders" className="text-sm font-bold text-gold-700">كل الطلبات</Link>}>
          {!recent ? (
            <Spinner />
          ) : recent.length === 0 ? (
            <p className="py-8 text-center text-espresso-400">لسه مفيش طلبات</p>
          ) : (
            <ul className="divide-y divide-cream-200">
              {recent.map((o) => {
                const st = statusMeta(o.status)
                return (
                  <li key={o.id} className="flex items-center gap-3 py-3">
                    <Link to={`/admin/orders/${o.id}`} className="min-w-0 flex-1">
                      <p className="truncate font-bold">
                        <span dir="ltr">#{o.order_number}</span> — {o.customer_name}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-espresso-400">
                        <span className={`chip ${st.cls}`}>{st.label}</span>
                        <span>{formatDate(o.created_at)}</span>
                      </p>
                    </Link>
                    <span className="shrink-0 text-end font-bold">{egp(o.total)}</span>
                    <WhatsAppButton order={o} items={o.order_items} compact />
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}
