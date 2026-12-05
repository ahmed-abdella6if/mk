import { Link } from 'react-router-dom'
import { ArrowLeft, ShoppingBag, Trash2, AlertCircle } from 'lucide-react'
import { useCart, useCartRefresh } from '../context/CartContext'
import { bundleItemLabel } from '../lib/bundles'
import { egp, weightLabel } from '../lib/format'
import { EmptyState, QtyStepper, useSeo } from '../components/ui'

function WeightSelect({ item, onChange }) {
  const opts = new Set(item.weights || [])
  if (item.grams) opts.add(item.grams)
  const list = [...opts].sort((a, b) => a - b)
  return (
    <select
      aria-label="غيّر الوزن"
      value={item.grams}
      onChange={(e) => onChange(Number(e.target.value))}
      className="rounded-full border border-cream-200 bg-cream-100/60 px-3 py-1.5 text-sm font-bold focus:border-gold-400 focus:outline-none"
    >
      {list.map((g) => (
        <option key={g} value={g}>{weightLabel(g)}</option>
      ))}
    </select>
  )
}

export default function Cart() {
  const { items, subtotal, remove, setQty, changeWeight } = useCart()
  useSeo('سلة المشتريات')
  useCartRefresh()

  if (!items.length)
    return (
      <div className="container-x py-16">
        <EmptyState icon={ShoppingBag} title="السلة لسه فاضية" text="اختار من منتجاتنا اللي تحبها وابدأ طلبك">
          <Link to="/products" className="btn-gold">ابدأ التسوّق</Link>
        </EmptyState>
      </div>
    )

  const hasUnavailable = items.some((i) => i.unavailable)

  return (
    <div className="container-x py-8 sm:py-12">
      <h1 className="mb-8 font-display text-3xl font-bold sm:text-4xl">سلة المشتريات</h1>
      <div className="grid gap-8 lg:grid-cols-3">
        <ul className="space-y-4 lg:col-span-2">
          {items.map((i) => {
            const href = i.bundle_id ? (i.slug ? `/offer/${i.slug}` : '/offers') : `/product/${i.slug}`
            return (
            <li key={i.key} className={`card flex gap-4 p-3 sm:p-4 ${i.unavailable ? 'opacity-70 ring-1 ring-rose-200' : ''}`}>
              <Link to={href} className="shrink-0">
                <img src={i.image} alt={i.name} className="h-24 w-24 rounded-2xl object-cover sm:h-28 sm:w-28" loading="lazy" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link to={href} className="font-display text-lg font-bold hover:text-gold-700">{i.name}</Link>
                    {i.bundle_id ? (
                      <>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm">
                          <span className="chip bg-rose-50 text-rose-700">عرض</span>
                          <span className="text-espresso-400">{egp(i.unit_price)} للباقة</span>
                          {i.original_price > i.unit_price && <span className="text-espresso-400 line-through">{egp(i.original_price)}</span>}
                        </p>
                        <ul className="mt-1 text-xs leading-relaxed text-espresso-500">
                          {(i.contents || []).map((c, k) => <li key={k}>• {bundleItemLabel(c)}</li>)}
                        </ul>
                      </>
                    ) : (
                      <p className="text-sm text-espresso-400">
                        {i.type === 'weight' ? `${weightLabel(i.grams)} • ${egp(i.unit_price)} للعبوة` : `${egp(i.unit_price)} للقطعة`}
                        {i.original_price > i.unit_price && <span className="ms-1.5 line-through">{egp(i.original_price)}</span>}
                      </p>
                    )}
                    {i.unavailable && (
                      <p className="mt-1 flex items-center gap-1 text-sm font-bold text-rose-600"><AlertCircle size={15} /> مش متاح دلوقتي</p>
                    )}
                  </div>
                  <button onClick={() => remove(i.key)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-espresso-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`شيل ${i.name}`}>
                    <Trash2 size={18} />
                  </button>
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {i.type === 'weight' && <WeightSelect item={i} onChange={(g) => changeWeight(i.key, g)} />}
                    <QtyStepper size="sm" value={i.qty} onChange={(q) => setQty(i.key, q)} />
                  </div>
                  <span className="font-display text-lg font-bold text-gold-700">{egp(i.unit_price * i.qty)}</span>
                </div>
              </div>
            </li>
            )
          })}
        </ul>

        <aside className="card h-fit p-6 lg:sticky lg:top-28">
          <h2 className="mb-4 font-display text-xl font-bold">ملخص الطلب</h2>
          <dl className="space-y-3 text-espresso-600">
            <div className="flex justify-between"><dt>عدد القطع</dt><dd>{items.reduce((s, i) => s + i.qty, 0)}</dd></div>
            <div className="flex justify-between"><dt>المجموع</dt><dd className="font-bold">{egp(subtotal)}</dd></div>
            <div className="flex justify-between text-sm"><dt>الشحن</dt><dd>بيتحسب حسب المحافظة</dd></div>
          </dl>
          <div className="my-4 h-px bg-cream-200" />
          {hasUnavailable && <p className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">شيل المنتجات الغير متاحة علشان تكمّل الطلب</p>}
          <Link
            to="/checkout"
            className={`btn-gold w-full py-4 text-lg ${hasUnavailable ? 'pointer-events-none opacity-50' : ''}`}
            aria-disabled={hasUnavailable}
          >
            كمّل الطلب <ArrowLeft size={20} />
          </Link>
          <Link to="/products" className="btn-ghost mt-2 w-full">كمّل تسوّق</Link>
        </aside>
      </div>
    </div>
  )
}
