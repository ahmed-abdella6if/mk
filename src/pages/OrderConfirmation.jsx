import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CheckCircle2, PackageSearch } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useSite } from '../context/SiteContext'
import { egp, formatDate, PAYMENT_LABELS, statusMeta, weightLabel, whatsappLink } from '../lib/format'
import { bundleItemLabel } from '../lib/bundles'
import { EmptyState, Spinner, useSeo, WhatsAppIcon } from '../components/ui'

export default function OrderConfirmation() {
  const { number } = useParams()
  const [params] = useSearchParams()
  const token = params.get('t')
  const [order, setOrder] = useState(undefined)
  const { s } = useSite()
  useSeo('تم استلام طلبك')

  useEffect(() => {
    if (!token) return setOrder(null)
    supabase
      .rpc('get_order_public', { p_order_number: number, p_token: token })
      .then(({ data, error }) => setOrder(error ? null : data))
  }, [number, token])

  if (order === undefined) return <Spinner full />
  if (!order)
    return (
      <div className="container-x py-16">
        <EmptyState icon={PackageSearch} title="مش لاقيين الطلب ده" text="اتأكد من اللينك أو كلّمنا على واتساب">
          <Link to="/" className="btn-gold">الرئيسية</Link>
        </EmptyState>
      </div>
    )

  const wa = s('contact').whatsapp
  const st = statusMeta(order.status)

  return (
    <div className="container-x max-w-3xl py-10 sm:py-14">
      <div className="card animate-fadeUp overflow-hidden">
        <div className="bg-gradient-to-l from-gold-500 to-gold-600 px-6 py-10 text-center text-white">
          <CheckCircle2 size={64} strokeWidth={1.5} className="mx-auto mb-4 animate-pop" />
          <h1 className="font-display text-3xl font-bold sm:text-4xl">شكراً يا {order.customer_name.split(' ')[0]}! طلبك وصلنا</h1>
          <p className="mt-2 text-gold-50">هنكلّمك قريب علشان نأكد الطلب ونتفق على ميعاد التوصيل</p>
          <div className="mt-6 inline-flex flex-col rounded-2xl bg-white/15 px-6 py-3 backdrop-blur">
            <span className="text-sm text-gold-50">رقم الطلب</span>
            <span className="font-latin text-3xl font-semibold tracking-wider" dir="ltr">#{order.order_number}</span>
          </div>
        </div>

        <div className="space-y-6 p-5 sm:p-8">
          <div className="grid gap-4 text-sm sm:grid-cols-2">
            <div className="rounded-2xl bg-cream-100 p-4">
              <p className="mb-1 font-bold text-espresso-400">التوصيل إلى</p>
              <p className="font-bold">{order.customer_name}</p>
              <p dir="ltr" className="text-end">{order.phone}</p>
              <p>{order.governorate} — {order.city}</p>
              <p className="text-espresso-500">{order.address}</p>
            </div>
            <div className="rounded-2xl bg-cream-100 p-4">
              <p className="mb-1 font-bold text-espresso-400">تفاصيل</p>
              <p>التاريخ: {formatDate(order.created_at)}</p>
              <p>الدفع: {PAYMENT_LABELS[order.payment_method] || order.payment_method}</p>
              <p className="mt-1">الحالة: <span className={`chip ${st.cls}`}>{st.label}</span></p>
            </div>
          </div>

          <ul className="divide-y divide-cream-200">
            {order.items.map((i, idx) => (
              <li key={idx} className="flex items-center gap-3 py-3">
                {i.image_url && <img src={i.image_url} alt="" className="h-14 w-14 rounded-xl object-cover" />}
                <div className="flex-1">
                  <p className="font-bold">{i.product_name}</p>
                  <p className="text-sm text-espresso-400">
                    {i.weight_grams ? `${weightLabel(i.weight_grams)} • ` : ''}{i.quantity} × {egp(i.unit_price)}
                  </p>
                  {i.bundle_contents && (
                    <ul className="mt-1 text-xs leading-relaxed text-espresso-500">
                      {i.bundle_contents.map((c, k) => <li key={k}>• {bundleItemLabel(c)}</li>)}
                    </ul>
                  )}
                </div>
                <span className="font-bold">{egp(i.line_total)}</span>
              </li>
            ))}
          </ul>

          <dl className="space-y-2 rounded-2xl bg-cream-100 p-4">
            <div className="flex justify-between"><dt>المجموع</dt><dd>{egp(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>الشحن</dt><dd>{egp(order.delivery_fee)}</dd></div>
            <div className="flex justify-between border-t border-cream-200 pt-2 text-lg font-bold"><dt>الإجمالي</dt><dd className="text-gold-700">{egp(order.total)}</dd></div>
          </dl>

          <p className="text-center text-sm text-espresso-400">احتفظ بلينك الصفحة دي علشان تتابع طلبك</p>

          <div className="flex flex-col gap-3 sm:flex-row">
            {wa && (
              <a
                href={whatsappLink(wa, `أهلا MK، عملت أوردر رقم #${order.order_number} وعايز أستفسر عنه`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn flex-1 bg-[#25D366] text-white hover:brightness-95"
              >
                <WhatsAppIcon /> كلّمنا على واتساب
              </a>
            )}
            <Link to="/products" className="btn-outline flex-1">كمّل تسوّق</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
