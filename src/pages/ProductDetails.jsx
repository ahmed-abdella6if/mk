import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ShieldCheck, Truck, Leaf } from 'lucide-react'
import { fetchProductBySlug, fetchProducts } from '../lib/api'
import { discountPercent, egp, PRODUCT_STATUS, sortedImages, startingPrice } from '../lib/format'
import PurchasePanel from '../components/PurchasePanel'
import ProductCard from '../components/ProductCard'
import { SectionHeading, Spinner, useSeo } from '../components/ui'
import NotFound from './NotFound'

function Gallery({ product }) {
  const imgs = sortedImages(product)
  const [i, setI] = useState(0)
  useEffect(() => setI(0), [product.id])
  const current = imgs[i]?.url || '/logo.png'
  const comingSoon = product.status === 'coming_soon'
  return (
    <div className="lg:sticky lg:top-28">
      <div className="relative overflow-hidden rounded-[2rem] bg-white shadow-soft">
        <img src={current} alt={imgs[i]?.alt || product.name} className="aspect-square w-full object-cover" />
        {comingSoon && (
          <div className="absolute start-4 top-4 rounded-2xl border border-gold-300/60 bg-espresso/80 px-4 py-2 text-center shadow-lift backdrop-blur-sm">
            <span className="block font-latin text-[10px] uppercase tracking-[.35em] text-gold-200">Coming Soon</span>
            <span className="font-display text-lg font-bold text-white">قريباً</span>
          </div>
        )}
      </div>
      {imgs.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {imgs.map((im, idx) => (
            <button
              key={im.id}
              type="button"
              onClick={() => setI(idx)}
              aria-label={`صورة ${idx + 1}`}
              className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl ring-2 transition ${idx === i ? 'ring-gold-500' : 'ring-transparent opacity-70 hover:opacity-100'}`}
            >
              <img src={im.url} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function ProductDetails() {
  const { slug } = useParams()
  const [product, setProduct] = useState(undefined)
  const [related, setRelated] = useState([])

  useEffect(() => {
    setProduct(undefined)
    fetchProductBySlug(slug).then(setProduct).catch(() => setProduct(null))
  }, [slug])

  useEffect(() => {
    if (!product) return
    fetchProducts({ categoryId: product.category_id, excludeId: product.id, limit: 4 })
      .then(async (r) => (r.length >= 2 ? r : fetchProducts({ excludeId: product.id, featured: true, limit: 4 })))
      .then(setRelated)
      .catch(() => setRelated([]))
  }, [product])

  useSeo(product?.name, product?.short_description)

  if (product === undefined) return <Spinner full />
  if (!product || !product.is_visible) return <NotFound />

  const st = PRODUCT_STATUS[product.status]
  const isWeight = product.product_type === 'weight'

  return (
    <div className="container-x py-6 sm:py-10">
      <nav className="mb-5 text-sm text-espresso-400" aria-label="مسار التصفح">
        <Link to="/" className="hover:text-gold-600">الرئيسية</Link>
        <span className="mx-2">/</span>
        {product.category && (
          <>
            <Link to={`/category/${product.category.slug}`} className="hover:text-gold-600">{product.category.name}</Link>
            <span className="mx-2">/</span>
          </>
        )}
        <span className="text-espresso-600">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <Gallery product={product} />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`chip ${st.cls}`}>{st.label}</span>
            {product.badge && product.status === 'available' && <span className="chip bg-gold-100 text-gold-800">{product.badge}</span>}
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-4xl">{product.name}</h1>
          {product.short_description && <p className="mt-2 text-lg text-espresso-500">{product.short_description}</p>}

          {product.status !== 'coming_soon' && (
            <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-2">
              <span className="font-display text-3xl font-bold text-gold-700">
                {isWeight ? egp(product.price_per_100g) : egp(startingPrice(product))}
              </span>
              {discountPercent(product) > 0 && (
                <span className="text-lg text-espresso-400 line-through">{egp(product.compare_at_price)}</span>
              )}
              {isWeight && <span className="text-espresso-400">لكل 100 جرام</span>}
              {discountPercent(product) > 0 && <span className="chip bg-rose-600 text-white">خصم {discountPercent(product)}%</span>}
            </div>
          )}

          <div className="my-6 h-px bg-cream-200" />
          <PurchasePanel key={product.id} product={product} />

          <div className="mt-6 grid grid-cols-3 gap-2 text-center text-xs font-bold text-espresso-500 sm:text-sm">
            <div className="rounded-2xl bg-white p-3 shadow-soft"><Truck className="mx-auto mb-1 text-gold-500" size={22} />توصيل لكل مصر</div>
            <div className="rounded-2xl bg-white p-3 shadow-soft"><ShieldCheck className="mx-auto mb-1 text-gold-500" size={22} />الدفع عند الاستلام</div>
            <div className="rounded-2xl bg-white p-3 shadow-soft"><Leaf className="mx-auto mb-1 text-gold-500" size={22} />طازة ومختارة</div>
          </div>

          {product.description && (
            <div className="mt-8">
              <h2 className="mb-3 font-display text-xl font-bold">عن المنتج</h2>
              <div className="space-y-2 leading-loose text-espresso-600">
                {product.description.split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
              </div>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <SectionHeading title="ممكن يعجبك كمان" />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {related.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}
    </div>
  )
}
