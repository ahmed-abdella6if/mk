import { Link } from 'react-router-dom'
import { Check, Clock, Plus } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { egp } from '../lib/format'
import { bundleImages, bundleItemLabel, bundleUrl, quoteBundle, savingLabel, sortedBundleItems } from '../lib/bundles'

function Collage({ bundle }) {
  if (bundle.image_url)
    return <img src={bundle.image_url} alt={bundle.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
  const imgs = bundleImages(bundle).slice(0, 4)
  if (imgs.length <= 1)
    return <img src={imgs[0] || '/logo.png'} alt={bundle.name} loading="lazy" className="h-full w-full object-cover" />
  return (
    <div className={`grid h-full w-full gap-0.5 bg-cream-200 ${imgs.length === 2 ? 'grid-cols-2' : 'grid-cols-2 grid-rows-2'}`}>
      {imgs.map((u, i) => (
        <img
          key={u}
          src={u}
          alt=""
          loading="lazy"
          className={`h-full w-full object-cover ${imgs.length === 3 && i === 0 ? 'row-span-2' : ''}`}
        />
      ))}
    </div>
  )
}

export default function BundleCard({ bundle, index = 0 }) {
  const { addBundle } = useCart()
  const q = quoteBundle(bundle)
  const items = sortedBundleItems(bundle).filter((i) => i.product)

  return (
    <article
      className="group card flex animate-fadeUp flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <Link to={bundleUrl(bundle)} className="relative block aspect-[4/3] overflow-hidden bg-cream-100">
        <Collage bundle={bundle} />
        {q.saving > 0 && (
          <span className="absolute start-3 top-3 rounded-full bg-rose-600 px-3 py-1 text-sm font-extrabold text-white shadow-soft">
            {savingLabel(q)}
          </span>
        )}
        {bundle.badge && (
          <span className="chip absolute end-3 top-3 bg-white/95 text-gold-700 shadow-soft">{bundle.badge}</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="font-display text-lg font-bold leading-snug sm:text-xl">
          <Link to={bundleUrl(bundle)} className="hover:text-gold-700">{bundle.name}</Link>
        </h3>
        {bundle.description && <p className="mt-1 line-clamp-2 text-sm text-espresso-500">{bundle.description}</p>}

        <ul className="mt-3 space-y-1.5 text-sm">
          {items.map((i) => (
            <li key={i.id} className="flex items-start gap-2">
              <Check size={16} className="mt-0.5 shrink-0 text-gold-600" />
              <span>{bundleItemLabel({ name: i.product.name, weight_grams: i.product.product_type === 'weight' ? i.weight_grams : null, quantity: i.quantity })}</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-4">
          <div className="mb-3 flex flex-wrap items-baseline gap-x-2">
            <span className="font-display text-2xl font-bold text-gold-700">{egp(q.price)}</span>
            {q.saving > 0 && <span className="text-sm text-espresso-400 line-through">{egp(q.original)}</span>}
          </div>
          {bundle.ends_at && (
            <p className="mb-3 flex items-center gap-1.5 text-xs font-bold text-rose-700">
              <Clock size={14} /> العرض لحد {new Date(bundle.ends_at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' })}
            </p>
          )}
          {q.available ? (
            <button onClick={() => addBundle(bundle)} className="btn-gold w-full py-3">
              <Plus size={18} /> أضف العرض للسلة
            </button>
          ) : (
            <div className="rounded-full bg-cream-100 py-3 text-center text-sm font-bold text-espresso-400">مش متاح دلوقتي</div>
          )}
        </div>
      </div>
    </article>
  )
}
