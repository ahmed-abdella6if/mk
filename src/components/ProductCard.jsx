import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, Plus } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { compareAtPrice, coverImage, defaultWeight, discountPercent, egp, sortedWeights, startingPrice, unitPrice, weightLabel } from '../lib/format'

export default function ProductCard({ product, index = 0 }) {
  const { add } = useCart()
  const isWeight = product.product_type === 'weight'
  const weights = sortedWeights(product)
  const [grams, setGrams] = useState(() => defaultWeight(product))
  const comingSoon = product.status === 'coming_soon'
  const oos = product.status === 'out_of_stock'
  const price = isWeight ? unitPrice(product, grams) : startingPrice(product)
  const was = compareAtPrice(product, grams)
  const off = discountPercent(product)

  return (
    <article
      className="group card flex animate-fadeUp flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <Link to={`/product/${product.slug}`} className="relative block aspect-square overflow-hidden bg-cream-100">
        <img
          src={coverImage(product)}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className={`h-full w-full object-cover transition duration-700 group-hover:scale-105 ${comingSoon ? 'scale-[1.02] brightness-[.85]' : ''}`}
        />
        {comingSoon && (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-t from-espresso/70 via-espresso/10 to-transparent">
            <div className="rounded-full border border-gold-300/70 bg-espresso/70 px-5 py-2 text-center backdrop-blur-sm">
              <span className="block font-latin text-[11px] uppercase tracking-[.3em] text-gold-200">Coming Soon</span>
              <span className="font-display text-lg font-bold text-white">قريباً</span>
            </div>
          </div>
        )}
        {!comingSoon && (product.badge || off > 0) && (
          <div className="absolute start-3 top-3 flex flex-col items-start gap-1.5">
            {off > 0 && <span className="rounded-full bg-rose-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-soft">خصم {off}%</span>}
            {product.badge && <span className="chip bg-white/95 text-gold-700 shadow-soft">{product.badge}</span>}
          </div>
        )}
        {oos && <span className="chip absolute end-3 top-3 bg-rose-600 text-white">نفذت الكمية</span>}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {product.category?.name && <span className="mb-1 text-xs font-bold text-gold-600">{product.category.name}</span>}
        <h3 className="font-display text-lg font-bold leading-snug sm:text-xl">
          <Link to={`/product/${product.slug}`} className="hover:text-gold-700">{product.name}</Link>
        </h3>
        {product.short_description && <p className="mt-1 line-clamp-2 text-sm text-espresso-500">{product.short_description}</p>}

        <div className="mt-auto pt-4">
          {comingSoon ? (
            <div className="flex items-center justify-center gap-2 rounded-full border border-gold-200 bg-gold-50 py-2.5 text-sm font-bold text-gold-700">
              <Clock size={16} /> هينزل قريباً
            </div>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-x-2">
                <div className="whitespace-nowrap">
                  <span className="font-display text-lg font-bold text-gold-700 sm:text-xl">{egp(price)}</span>
                  {isWeight && <span className="ms-1 text-xs text-espresso-400">/ {weightLabel(grams)}</span>}
                  {was && <span className="block text-xs text-espresso-400 line-through">{egp(was)}</span>}
                </div>
                {isWeight && <span className="hidden text-[11px] text-espresso-400 sm:inline">{egp(product.price_per_100g)} لكل 100جم</span>}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                {isWeight && weights.length > 0 && (
                  <select
                    aria-label={`وزن ${product.name}`}
                    value={grams}
                    onChange={(e) => setGrams(Number(e.target.value))}
                    disabled={oos}
                    className="w-full min-w-0 flex-1 rounded-full border border-cream-200 bg-cream-100/50 px-3 py-2 text-sm font-bold focus:border-gold-400 focus:outline-none sm:w-auto"
                  >
                    {weights.map((g) => (
                      <option key={g} value={g}>{weightLabel(g)}</option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  disabled={oos}
                  onClick={() => add(product, grams, 1)}
                  className={`btn-gold w-full py-2 text-sm sm:w-auto ${isWeight ? 'px-4' : 'flex-1'}`}
                  aria-label={`أضف ${product.name} للسلة`}
                >
                  <Plus size={17} /> {isWeight ? 'أضف' : 'أضف للسلة'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </article>
  )
}

export function ProductGridSkeleton({ n = 4 }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="card overflow-hidden">
          <div className="skeleton aspect-square rounded-none" />
          <div className="space-y-2 p-4">
            <div className="skeleton h-4 w-1/3" />
            <div className="skeleton h-5 w-3/4" />
            <div className="skeleton h-9 w-full rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}
