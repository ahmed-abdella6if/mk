import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, Search } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { egp, formatDate, ORDER_STATUSES, PAYMENT_LABELS, statusMeta } from '../lib/format'
import { Spinner } from '../components/ui'
import { PageHeader } from './kit'
import { WhatsAppButton } from './OrderDetail'
import DeleteOrderButton from './DeleteOrder'

const PAGE = 30

export default function Orders() {
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const [q, setQ] = useState(params.get('q') || '')
  const status = params.get('status') || ''
  const from = params.get('from') || ''
  const to = params.get('to') || ''
  const page = Number(params.get('page') || 0)
  const [rows, setRows] = useState(null)
  const [count, setCount] = useState(0)
  const [tick, setTick] = useState(0)

  // reload the list when a new order arrives (realtime)
  useEffect(() => {
    const on = () => setTick((t) => t + 1)
    window.addEventListener('mk:new-order', on)
    return () => window.removeEventListener('mk:new-order', on)
  }, [])

  const setParam = (k, v) => {
    const n = new URLSearchParams(params)
    if (v) n.set(k, v)
    else n.delete(k)
    if (k !== 'page') n.delete('page')
    setParams(n, { replace: true })
  }

  useEffect(() => {
    const t = setTimeout(() => setParam('q', q.trim()), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  useEffect(() => {
    setRows(null)
    let query = supabase
      .from('orders')
      .select('*, order_items(product_name,weight_grams,quantity,line_total,bundle_contents)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(page * PAGE, page * PAGE + PAGE - 1)
    const s = (params.get('q') || '').replace(/[%,()*]/g, ' ').trim()
    if (s) query = query.or(`customer_name.ilike.*${s}*,phone.ilike.*${s}*,whatsapp.ilike.*${s}*,order_number.ilike.*${s}*`)
    if (status) query = query.eq('status', status)
    if (from) query = query.gte('created_at', new Date(`${from}T00:00:00+02:00`).toISOString())
    if (to) query = query.lte('created_at', new Date(`${to}T23:59:59+02:00`).toISOString())
    query.then(({ data, count: c }) => {
      setRows(data || [])
      setCount(c || 0)
    })
  }, [params, tick])

  const updateStatus = async (id, s) => {
    setRows((r) => r.map((o) => (o.id === id ? { ...o, status: s } : o)))
    const { error } = await supabase.from('orders').update({ status: s }).eq('id', id)
    if (error) alert('حصل خطأ في تحديث الحالة')
  }

  const removeRow = (o) => {
    setRows((r) => r.filter((x) => x.id !== o.id))
    setCount((c) => Math.max(0, c - 1))
  }

  const pages = Math.ceil(count / PAGE)

  return (
    <div>
      <PageHeader title="الطلبات" subtitle={`${count} طلب`} />
      <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl border border-cream-200 bg-white p-3 sm:gap-3 lg:grid-cols-4">
        <div className="relative col-span-2 lg:col-span-1">
          <Search size={17} className="absolute start-3 top-1/2 -translate-y-1/2 text-espresso-400" />
          <input className="input py-2.5 ps-10" placeholder="بحث بالاسم، الموبايل، أو رقم الطلب" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input col-span-2 py-2.5 lg:col-span-1" value={status} onChange={(e) => setParam('status', e.target.value)} aria-label="فلترة بالحالة">
          <option value="">كل الحالات</option>
          {ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <label className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-espresso-500 sm:gap-2 sm:text-sm">
          من <input type="date" className="input min-w-0 px-2 py-2 text-sm sm:px-3" value={from} onChange={(e) => setParam('from', e.target.value)} />
        </label>
        <label className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-espresso-500 sm:gap-2 sm:text-sm">
          لـ <input type="date" className="input min-w-0 px-2 py-2 text-sm sm:px-3" value={to} onChange={(e) => setParam('to', e.target.value)} />
        </label>
      </div>

      {!rows ? (
        <Spinner full />
      ) : rows.length === 0 ? (
        <p className="rounded-2xl bg-white py-16 text-center text-espresso-400">مفيش طلبات مطابقة</p>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-cream-200 bg-white md:block">
            <table className="w-full text-sm">
              <thead className="bg-cream-100/70 text-espresso-500">
                <tr>
                  {['رقم الطلب', 'العميل', 'الموبايل', 'التاريخ', 'الإجمالي', 'الدفع', 'الحالة', ''].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-3 text-start font-bold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {rows.map((o) => (
                  <tr key={o.id} className="cursor-pointer hover:bg-cream-100/40" onClick={() => nav(`/admin/orders/${o.id}`)}>
                    <td className="whitespace-nowrap px-4 py-3 font-bold" dir="ltr">#{o.order_number}</td>
                    <td className="px-4 py-3 font-bold">{o.customer_name}<div className="text-xs font-normal text-espresso-400">{o.governorate}</div></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span dir="ltr" className="whitespace-nowrap">{o.phone}</span>
                        <WhatsAppButton order={o} items={o.order_items} compact />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-espresso-500">{formatDate(o.created_at)}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold">{egp(o.total)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-espresso-500">{PAYMENT_LABELS[o.payment_method] || o.payment_method}</td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={o.status}
                        onChange={(e) => updateStatus(o.id, e.target.value)}
                        className={`rounded-full border-0 px-3 py-1.5 text-xs font-bold ${statusMeta(o.status).cls}`}
                        aria-label="حالة الطلب"
                      >
                        {ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <span className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-gold-700"><Eye size={16} /> فتح</span>
                        <DeleteOrderButton order={o} onDeleted={removeRow} compact />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {rows.map((o) => (
              <li key={o.id} className="cursor-pointer rounded-2xl border border-cream-200 bg-white p-4 active:bg-cream-100/50" onClick={() => nav(`/admin/orders/${o.id}`)}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-espresso-400"><span dir="ltr">#{o.order_number}</span></p>
                    <p className="truncate font-bold">{o.customer_name}</p>
                    <p className="text-xs text-espresso-400">{o.governorate ? `${o.governorate} • ` : ''}{formatDate(o.created_at)}</p>
                  </div>
                  <div className="flex shrink-0 items-start gap-1">
                    <span className="font-display text-lg font-bold">{egp(o.total)}</span>
                    <DeleteOrderButton order={o} onDeleted={removeRow} compact className="-me-2 -mt-1.5" />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-2">
                    <span dir="ltr" className="text-sm">{o.phone}</span>
                    <WhatsAppButton order={o} items={o.order_items} compact />
                  </div>
                  <select
                    value={o.status}
                    onChange={(e) => updateStatus(o.id, e.target.value)}
                    className={`rounded-full border-0 px-3 py-1.5 text-xs font-bold ${statusMeta(o.status).cls}`}
                    aria-label="حالة الطلب"
                  >
                    {ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              </li>
            ))}
          </ul>

          {pages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <button className="btn-ghost" disabled={page === 0} onClick={() => setParam('page', String(page - 1))}>السابق</button>
              <span className="text-sm text-espresso-500">{page + 1} / {pages}</span>
              <button className="btn-ghost" disabled={page + 1 >= pages} onClick={() => setParam('page', String(page + 1))}>التالي</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
