import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Copy, MapPin, Phone, Printer } from 'lucide-react'
import { supabase } from '../lib/supabase'
import {
  egp, formatDate, ORDER_STATUSES, orderWhatsAppMessage, PAYMENT_LABELS, statusMeta, toWhatsAppNumber, weightLabel, whatsappLink,
} from '../lib/format'
import { Spinner, WhatsAppIcon } from '../components/ui'
import { Panel, useSaver } from './kit'
import DeleteOrderButton from './DeleteOrder'
import { bundleItemLabel } from '../lib/bundles'

function BundleContents({ item }) {
  if (!item.bundle_contents) return null
  return (
    <ul className="mt-1 rounded-lg bg-rose-50/60 px-2 py-1.5 text-xs leading-relaxed text-espresso-600">
      {item.bundle_contents.map((c, k) => <li key={k}>• {bundleItemLabel(c)}</li>)}
    </ul>
  )
}

/** Opens WhatsApp (app on mobile / Web on desktop) with a pre-filled message. Admin reviews & sends manually. */
export function WhatsAppButton({ order, items, compact, label = 'واتساب', className = '' }) {
  const target = order.whatsapp || order.phone
  const href = whatsappLink(target, orderWhatsAppMessage(order, items))
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={`مراسلة ${order.customer_name} على واتساب (+${toWhatsAppNumber(target)})`}
      aria-label={`مراسلة ${order.customer_name} على واتساب`}
      className={
        compact
          ? 'grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#25D366] text-white transition hover:brightness-95'
          : `btn bg-[#25D366] px-5 py-2.5 text-white hover:brightness-95 ${className}`
      }
      onClick={(e) => e.stopPropagation()}
    >
      <WhatsAppIcon size={compact ? 18 : 20} />
      {!compact && label}
    </a>
  )
}

export default function OrderDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const [order, setOrder] = useState(undefined)
  const [notes, setNotes] = useState('')
  const [st, run] = useSaver()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        setOrder(data)
        setNotes(data?.admin_notes || '')
      })
  }, [id])

  if (order === undefined) return <Spinner full />
  if (!order) return <p className="py-10 text-center">الطلب مش موجود</p>

  const items = order.order_items || []
  const updateStatus = (status) =>
    run(async () => {
      const { error } = await supabase.from('orders').update({ status }).eq('id', id)
      if (error) throw error
      setOrder((o) => ({ ...o, status }))
    })

  const message = orderWhatsAppMessage(order, items)
  const meta = statusMeta(order.status)

  return (
    <div className="print:text-black">
      <Link to="/admin/orders" className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-espresso-500 hover:text-gold-700 print:hidden">
        <ArrowRight size={16} /> رجوع للطلبات
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            طلب <span dir="ltr">#{order.order_number}</span>
          </h1>
          <p className="text-sm text-espresso-400">{formatDate(order.created_at)}</p>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap print:hidden">
          <WhatsAppButton order={order} items={items} label="راسل العميل" className="col-span-2 sm:col-span-1" />
          <button onClick={() => window.print()} className="btn-outline px-4 py-2.5"><Printer size={18} /> طباعة</button>
          <DeleteOrderButton order={order} onDeleted={() => nav('/admin/orders', { replace: true })} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="المنتجات">
            {/* Mobile: one card per item */}
            <ul className="divide-y divide-cream-200 sm:hidden">
              {items.map((i) => (
                <li key={i.id} className="flex gap-3 py-3">
                  {i.image_url && <img src={i.image_url} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />}
                  <div className="min-w-0 flex-1">
                    <p className="font-bold leading-snug">{i.bundle_contents && <span className="chip me-1 bg-rose-100 text-rose-700">عرض</span>}{i.product_name}</p>
                    <p className="mt-0.5 text-sm text-espresso-500">
                      {i.bundle_contents ? 'باقة' : i.weight_grams ? weightLabel(i.weight_grams) : 'سعر ثابت'} • × {i.quantity} • {egp(i.unit_price)}
                    </p>
                    <BundleContents item={i} />
                  </div>
                  <span className="shrink-0 font-bold">{egp(i.line_total)}</span>
                </li>
              ))}
            </ul>
            {/* Tablet/desktop: table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-cream-200 text-start text-espresso-400">
                    <th className="py-2 text-start font-bold">المنتج</th>
                    <th className="py-2 text-start font-bold">الوزن</th>
                    <th className="py-2 text-start font-bold">الكمية</th>
                    <th className="py-2 text-start font-bold">سعر الوحدة</th>
                    <th className="py-2 text-end font-bold">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {items.map((i) => (
                    <tr key={i.id}>
                      <td className="py-3">
                        <div className="flex items-center gap-3">
                          {i.image_url && <img src={i.image_url} alt="" className="h-11 w-11 rounded-lg object-cover" />}
                          <div>
                            <span className="font-bold">{i.bundle_contents && <span className="chip me-1 bg-rose-100 text-rose-700">عرض</span>}{i.product_name}</span>
                            <BundleContents item={i} />
                          </div>
                        </div>
                      </td>
                      <td>{i.weight_grams ? weightLabel(i.weight_grams) : <span className="text-espresso-400">{i.bundle_contents ? 'باقة' : 'سعر ثابت'}</span>}</td>
                      <td>× {i.quantity}</td>
                      <td>{egp(i.unit_price)}</td>
                      <td className="text-end font-bold">{egp(i.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="mt-4 space-y-2 rounded-xl bg-cream-100 p-4 text-sm">
              <div className="flex justify-between"><dt>المجموع</dt><dd>{egp(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>الشحن ({order.governorate})</dt><dd>{egp(order.delivery_fee)}</dd></div>
              <div className="flex justify-between border-t border-cream-200 pt-2 text-base font-bold"><dt>الإجمالي</dt><dd className="text-gold-700">{egp(order.total)}</dd></div>
              <div className="flex justify-between text-espresso-500"><dt>طريقة الدفع</dt><dd>{PAYMENT_LABELS[order.payment_method] || order.payment_method}</dd></div>
            </dl>
          </Panel>

          <Panel title="رسالة الواتساب" className="print:hidden" actions={
            <button
              className="inline-flex items-center gap-1 text-sm font-bold text-gold-700"
              onClick={() => navigator.clipboard?.writeText(message).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) })}
            >
              <Copy size={15} /> {copied ? 'اتنسخت' : 'نسخ'}
            </button>
          }>
            <pre className="whitespace-pre-wrap rounded-xl bg-[#e7fbe9] p-4 font-sans text-sm leading-relaxed text-espresso-700">{message}</pre>
            <p className="mt-2 text-xs text-espresso-400">الرسالة بتتفتح جاهزة في واتساب، وإنت اللي بتراجعها وتبعتها.</p>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="حالة الطلب">
            <span className={`chip mb-3 ${meta.cls}`}>{meta.label}</span>
            <div className="grid grid-cols-2 gap-2 print:hidden">
              {ORDER_STATUSES.map((s) => (
                <button
                  key={s.value}
                  onClick={() => updateStatus(s.value)}
                  disabled={st.saving}
                  className={`rounded-xl border px-2 py-2 text-sm font-bold transition ${
                    order.status === s.value ? 'border-gold-500 bg-gold-500 text-white' : 'border-cream-200 hover:border-gold-300'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            {st.error && <p className="mt-2 text-sm text-rose-600">{st.error}</p>}
            {st.saved && <p className="mt-2 text-sm font-bold text-emerald-600">اتحدّثت الحالة ✓</p>}
          </Panel>

          <Panel title="بيانات العميل">
            <p className="font-display text-lg font-bold">{order.customer_name}</p>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <a href={`tel:${order.phone}`} className="flex items-center gap-2 font-bold" dir="ltr"><Phone size={15} className="text-gold-600" /> {order.phone}</a>
                <WhatsAppButton order={{ ...order, whatsapp: order.phone }} items={items} compact />
              </div>
              {order.whatsapp && (
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-bold" dir="ltr"><WhatsAppIcon size={15} /> {order.whatsapp}</span>
                  <WhatsAppButton order={order} items={items} compact />
                </div>
              )}
              <p className="flex gap-2 pt-2"><MapPin size={15} className="mt-0.5 shrink-0 text-gold-600" /> <span>{order.governorate} — {order.city}<br />{order.address}</span></p>
              {order.notes && <p className="rounded-xl bg-amber-50 p-3 text-amber-900"><b>ملاحظات العميل:</b> {order.notes}</p>}
            </div>
          </Panel>

          <Panel title="ملاحظات داخلية" className="print:hidden">
            <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="ملاحظات للفريق (مش بتظهر للعميل)" />
            <button
              className="btn-outline mt-2 w-full py-2"
              onClick={() => run(async () => {
                const { error } = await supabase.from('orders').update({ admin_notes: notes }).eq('id', id)
                if (error) throw error
              })}
            >
              حفظ الملاحظة
            </button>
          </Panel>
        </div>
      </div>
    </div>
  )
}
