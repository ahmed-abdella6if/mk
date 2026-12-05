import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Clock, Leaf, Plus, ShieldCheck, Truck } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { coverImage, egp, unitPrice, weightLabel } from '../lib/format'
import { bundleImages, fetchBundleBySlug, fetchBundles, isBundleExpired, quoteBundle, savingLabel, sortedBundleItems } from '../lib/bundles'
import BundleCard from '../components/BundleCard'
import { QtyStepper, SectionHeading, Spinner, useSeo } from '../components/ui'
import NotFound from './NotFound'

function Gallery({ bundle, saving }) {
  const imgs = [bundle.image_url, ...bundleImages(bundle)].filter(Boolean).filter((u, k, a) => a.indexOf(u) === k)
  const [i, setI] = useState(0)
  useEffect(() => setI(0), [bundle.id])
  return (
    <div className="lg:sticky lg:top-28">
      <div className="relative overflow-hidden rounded-[2rem] bg-white shadow-soft">
        <img src={imgs[i] || '/logo.png'} alt={bundle.name} className="aspect-square w-full object-cover" />
        {saving && (
          <span className="absolute start-4 top-4 rounded-full bg-rose-600 px-4 py-1.5 font-extrabold text-white shadow-lift">{saving}</span>
        )}
      </div>
      {imgs.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {imgs.map((u, idx) => (
            <button
              key={u}
              type="button"
              onClick={() => setI(idx)}
              aria-label={`صورة ${idx + 1}`}
              className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl ring-2 transition ${idx === i ? 'ring-gold-500' : 'ring-transparent opacity-70 hover:opacity-100'}`}
            >
              <img src={u} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function OfferDetails() {
  const { slug } = useParams()
  const { addBundle } = useCart()
  const [bundle, setBundle] = useState(undefined)
  const [others, setOthers] = useState([])
  const [qty, setQty] = useState(1)

  useEffect(() => {
    setBundle(undefined)
    setQty(1)
    fetchBundleBySlug(slug).then(setBundle).catch(() => setBundle(null))
  }, [slug])

  useEffect(() => {
    if (!bundle) return
    fetchBundles({ limit: 4 })
      .then((r) => setOthers(r.filter((b) => b.id !== bundle.id).slice(0, 3)))
      .catch(() => setOthers([]))
  }, [bundle])

  useSeo(bundle?.name, bundle?.description)

  if (bundle === undefined) return <Spinner full />
  if (!bundle || !bundle.is_visible) return <NotFound />

  const q = quoteBundle(bundle)
  const expired = isBundleExpired(bundle)
  const items = sortedBundleItems(bundle).filter((i) => i.product)

  return (
    <div className="container-x py-6 sm:py-10">
      <nav className="mb-5 text-sm text-espresso-400" aria-label="مسار التصفح">
        <Link to="/" className="hover:text-gold-600">الرئيسية</Link>
        <span className="mx-2">/</span>
        <Link to="/offers" className="hover:text-gold-600">العروض</Link>
        <span className="mx-2">/</span>
        <span className="text-espresso-600">{bundle.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <Gallery bundle={bundle} saving={q.saving > 0 ? savingLabel(q) : null} />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip bg-rose-100 text-rose-700">عرض</span>
            {bundle.badge && <span className="chip bg-gold-100 text-gold-800">{bundle.badge}</span>}
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-4xl">{bundle.name}</h1>
          {bundle.description && (
            <div className="mt-2 space-y-1 text-lg text-espresso-500">
              {bundle.description.split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-3xl font-bold text-gold-700">{egp(q.price)}</span>
            {q.saving > 0 && (
              <>
                <span className="text-lg text-espresso-400 line-through">{egp(q.original)}</span>
                <span className="chip bg-emerald-100 text-emerald-800">هتوفّر {egp(q.saving)}</span>
              </>
            )}
          </div>
          {bundle.ends_at && !expired && (
            <p className="mt-3 flex items-center gap-1.5 text-sm font-bold text-rose-700">
              <Clock size={16} /> العرض متاح لحد {new Date(bundle.ends_at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' })}
            </p>
          )}

          <div className="my-6 h-px bg-cream-200" />

          <h2 className="mb-3 font-display text-xl font-bold">الباقة فيها</h2>
          <ul className="space-y-2">
            {items.map((i) => {
              const p = i.product
              const isWeight = p.product_type === 'weight'
              const off = p.status !== 'available' || !p.is_visible
              return (
                <li key={i.id}>
                  <Link to={`/product/${p.slug}`} className="flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-soft transition hover:ring-2 hover:ring-gold-200">
                    <img src={coverImage(p)} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" loading="lazy" />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold leading-snug">{p.name}</p>
                      <p className="text-sm text-espresso-500">
                        {isWeight ? weightLabel(i.weight_grams) : 'قطعة'}
                        {i.quantity > 1 ? ` × ${i.quantity}` : ''}
                      </p>
                      {off && <p className="text-xs font-bold text-rose-600">مش متاح دلوقتي</p>}
                    </div>
                    <span className="shrink-0 text-sm text-espresso-400">{egp(unitPrice(p, i.weight_grams) * i.quantity)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>

          <div className="mt-6 rounded-[1.75rem] bg-white p-4 shadow-soft sm:p-5">
            {q.available ? (
              <div className="flex items-center gap-3">
                <QtyStepper value={qty} onChange={(v) => setQty(Math.max(1, Math.min(99, v)))} />
                <button onClick={() => addBundle(bundle, qty)} className="btn-gold min-w-0 flex-1 whitespace-nowrap px-3 py-4 text-base sm:text-lg">
                  <Plus size={20} className="hidden shrink-0 sm:block" /> أضف للسلة • {egp(q.price * qty)}
                </button>
              </div>
            ) : (
              <p className="rounded-full bg-cream-100 py-4 text-center font-bold text-espresso-400">
                {expired ? 'العرض ده انتهى' : 'العرض مش متاح دلوقتي'}
              </p>
            )}
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2 text-center text-xs font-bold text-espresso-500 sm:text-sm">
            <div className="rounded-2xl bg-white p-3 shadow-soft"><Truck className="mx-auto mb-1 text-gold-500" size={22} />توصيل لكل مصر</div>
            <div className="rounded-2xl bg-white p-3 shadow-soft"><ShieldCheck className="mx-auto mb-1 text-gold-500" size={22} />الدفع عند الاستلام</div>
            <div className="rounded-2xl bg-white p-3 shadow-soft"><Leaf className="mx-auto mb-1 text-gold-500" size={22} />طازة ومختارة</div>
          </div>
        </div>
      </div>

      {others.length > 0 && (
        <section className="mt-20">
          <SectionHeading title="عروض تانية" />
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {others.map((b, i) => <BundleCard key={b.id} bundle={b} index={i} />)}
          </div>
        </section>
      )}
    </div>
  )
}
