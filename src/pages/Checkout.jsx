import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, ShoppingBag, Wallet } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useSite } from '../context/SiteContext'
import { supabase } from '../lib/supabase'
import { fetchProducts, orderErrorMessage } from '../lib/api'
import { egp, isEgyptMobile, weightLabel } from '../lib/format'
import { EmptyState, useSeo } from '../components/ui'

const FIELDS0 = { name: '', phone: '', whatsapp: '', governorate: '', city: '', address: '', notes: '' }

export default function Checkout() {
  const { items, subtotal, sync, clear } = useCart()
  const { zones, s } = useSite()
  const nav = useNavigate()
  const [f, setF] = useState(() => {
    try {
      return { ...FIELDS0, ...JSON.parse(localStorage.getItem('mk_checkout_v1') || '{}'), notes: '' }
    } catch {
      return FIELDS0
    }
  })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')
  useSeo('إتمام الطلب')

  const ids = items.map((i) => i.product_id).sort().join(',')
  useEffect(() => {
    if (ids) fetchProducts({ ids: [...new Set(ids.split(','))] }).then(sync).catch(() => {})
  }, [ids, sync])

  const delivery = s('delivery')
  const zone = zones.find((z) => z.governorate === f.governorate)
  const fee = f.governorate ? Number(zone ? zone.fee : delivery.default_fee || 0) : null
  const total = subtotal + (fee || 0)

  const set = (k) => (e) => {
    setF((p) => ({ ...p, [k]: e.target.value }))
    setErrors((p) => ({ ...p, [k]: undefined }))
  }

  const validate = () => {
    const e = {}
    if (f.name.trim().length < 3) e.name = 'اكتب الاسم بالكامل'
    if (!isEgyptMobile(f.phone)) e.phone = 'اكتب رقم موبايل مصري صحيح (مثال: 01012345678)'
    if (f.whatsapp && !isEgyptMobile(f.whatsapp)) e.whatsapp = 'رقم الواتساب مش صحيح'
    if (!f.governorate) e.governorate = 'اختار المحافظة'
    if (!f.city.trim()) e.city = 'اكتب المدينة أو المنطقة'
    if (f.address.trim().length < 8) e.address = 'اكتب العنوان بالتفصيل (الشارع، رقم العمارة، علامة مميزة)'
    setErrors(e)
    return !Object.keys(e).length
  }

  const submit = async (e) => {
    e.preventDefault()
    setServerError('')
    if (!validate()) {
      document.querySelector('[aria-invalid="true"]')?.focus()
      return
    }
    setSubmitting(true)
    try {
      localStorage.setItem('mk_checkout_v1', JSON.stringify({ ...f, notes: '' }))
    } catch {
      /* ignore */
    }
    const payload = {
      customer: {
        name: f.name,
        phone: f.phone,
        whatsapp: f.whatsapp,
        governorate: f.governorate,
        city: f.city,
        address: f.address,
        notes: f.notes,
      },
      // Only ids, weights and quantities are sent — prices are computed on the server.
      items: items.map((i) => ({ product_id: i.product_id, weight_grams: i.grams, quantity: i.qty })),
    }
    const { data, error } = await supabase.rpc('place_order', { payload })
    setSubmitting(false)
    if (error) {
      setServerError(orderErrorMessage(error))
      return
    }
    clear()
    nav(`/order/${data.order_number}?t=${data.token}`, { replace: true })
  }

  if (!items.length)
    return (
      <div className="container-x py-16">
        <EmptyState icon={ShoppingBag} title="السلة فاضية" text="ضيف منتجات الأول علشان تكمّل الطلب">
          <Link to="/products" className="btn-gold">تسوّق دلوقتي</Link>
        </EmptyState>
      </div>
    )

  const field = (k, label, props = {}, optional) => (
    <div className={props.wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={`f-${k}`} className="label">
        {label} {optional ? <span className="font-normal text-espresso-400">(اختياري)</span> : <span className="text-rose-500">*</span>}
      </label>
      {props.as === 'textarea' ? (
        <textarea id={`f-${k}`} rows={3} value={f[k]} onChange={set(k)} className="input" aria-invalid={!!errors[k]} placeholder={props.placeholder} />
      ) : (
        <input
          id={`f-${k}`}
          value={f[k]}
          onChange={set(k)}
          className={`input ${errors[k] ? 'border-rose-400' : ''}`}
          aria-invalid={!!errors[k]}
          aria-describedby={errors[k] ? `e-${k}` : undefined}
          type={props.type || 'text'}
          inputMode={props.inputMode}
          autoComplete={props.autoComplete}
          placeholder={props.placeholder}
          dir={props.dir}
        />
      )}
      {errors[k] && <p id={`e-${k}`} className="mt-1 text-sm text-rose-600">{errors[k]}</p>}
    </div>
  )

  return (
    <div className="container-x py-8 sm:py-12">
      <h1 className="mb-8 font-display text-3xl font-bold sm:text-4xl">إتمام الطلب</h1>
      <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <section className="card p-5 sm:p-7">
            <h2 className="mb-5 font-display text-xl font-bold">بياناتك</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {field('name', 'الاسم بالكامل', { autoComplete: 'name', wide: true })}
              {field('phone', 'رقم الموبايل', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '01xxxxxxxxx', dir: 'ltr' })}
              {field('whatsapp', 'رقم الواتساب', { type: 'tel', inputMode: 'tel', placeholder: 'لو مختلف عن الموبايل', dir: 'ltr' }, true)}
            </div>
          </section>

          <section className="card p-5 sm:p-7">
            <h2 className="mb-5 font-display text-xl font-bold">عنوان التوصيل</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="f-governorate" className="label">المحافظة <span className="text-rose-500">*</span></label>
                <select
                  id="f-governorate"
                  value={f.governorate}
                  onChange={set('governorate')}
                  aria-invalid={!!errors.governorate}
                  className={`input ${errors.governorate ? 'border-rose-400' : ''}`}
                >
                  <option value="">اختار المحافظة</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.governorate}>{z.governorate}</option>
                  ))}
                </select>
                {errors.governorate && <p className="mt-1 text-sm text-rose-600">{errors.governorate}</p>}
              </div>
              {field('city', 'المدينة / المنطقة', { autoComplete: 'address-level2' })}
              {field('address', 'العنوان بالتفصيل', { as: 'textarea', wide: true, placeholder: 'اسم الشارع، رقم العمارة، الدور، علامة مميزة' })}
              {field('notes', 'ملاحظات إضافية', { as: 'textarea', wide: true, placeholder: 'أي ملاحظة عن الطلب أو ميعاد التوصيل' }, true)}
            </div>
          </section>

          <section className="card flex items-center gap-4 p-5 sm:p-7">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-gold-50 text-gold-600"><Wallet /></span>
            <div>
              <h2 className="font-bold">طريقة الدفع: الدفع عند الاستلام</h2>
              <p className="text-sm text-espresso-500">{delivery.note || 'ادفع كاش لما الأوردر يوصلك'}</p>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-2">
          <div className="card p-5 sm:p-6 lg:sticky lg:top-28">
            <h2 className="mb-4 font-display text-xl font-bold">ملخص الطلب</h2>
            <ul className="max-h-80 space-y-3 overflow-y-auto pe-1">
              {items.map((i) => (
                <li key={i.key} className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    <img src={i.image} alt="" className="h-14 w-14 rounded-xl object-cover" />
                    <span className="absolute -end-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-espresso px-1 text-[11px] font-bold text-white">{i.qty}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{i.name}</p>
                    <p className="text-xs text-espresso-400">
                      {i.type === 'weight' ? `${weightLabel(i.grams)} • ` : ''}{i.qty} × {egp(i.unit_price)}
                    </p>
                    {i.unavailable && <p className="text-xs font-bold text-rose-600">مش متاح دلوقتي</p>}
                  </div>
                  <span className="font-bold">{egp(i.unit_price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="my-4 h-px bg-cream-200" />
            <dl className="space-y-2.5">
              <div className="flex justify-between"><dt className="text-espresso-500">المجموع</dt><dd className="font-bold">{egp(subtotal)}</dd></div>
              <div className="flex justify-between">
                <dt className="text-espresso-500">مصاريف الشحن</dt>
                <dd className="font-bold">{fee == null ? <span className="text-sm font-normal text-espresso-400">اختار المحافظة</span> : egp(fee)}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-cream-200 pt-3">
                <dt className="text-lg font-bold">الإجمالي</dt>
                <dd className="font-display text-2xl font-bold text-gold-700">{egp(total)}</dd>
              </div>
            </dl>
            {serverError && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700" role="alert">{serverError}</p>}
            <button type="submit" disabled={submitting || items.some((i) => i.unavailable)} className="btn-gold mt-5 w-full py-4 text-lg">
              {submitting ? 'جاري تأكيد الطلب...' : 'تأكيد الطلب'}
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-espresso-400">
              <Lock size={13} /> الأسعار بتتأكد من السيستم وقت الطلب
            </p>
          </div>
        </aside>
      </form>
    </div>
  )
}
