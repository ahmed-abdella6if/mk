import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useParams, useSearchParams } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import { fetchProducts } from '../lib/api'
import { startingPrice } from '../lib/format'
import ProductCard, { ProductGridSkeleton } from '../components/ProductCard'
import { EmptyState, Spinner, useSeo } from '../components/ui'
import NotFound from './NotFound'

export default function Products() {
  const { slug } = useParams()
  const [params] = useSearchParams()
  const q = params.get('q') || ''
  const { categories, loaded } = useSite()
  const category = slug ? categories.find((c) => c.slug === slug) : null
  const [items, setItems] = useState(null)
  const [sort, setSort] = useState('default')

  useSeo(category ? category.name : q ? `نتائج البحث: ${q}` : 'كل المنتجات', category?.description)

  useEffect(() => {
    if (slug && !category) return
    setItems(null)
    fetchProducts({ categoryId: category?.id, search: q || undefined })
      .then(setItems)
      .catch(() => setItems([]))
  }, [slug, category?.id, q])

  const sorted = useMemo(() => {
    if (!items) return null
    const list = [...items]
    // keep coming soon items last when sorting by price
    if (sort === 'price_asc') list.sort((a, b) => startingPrice(a) - startingPrice(b))
    if (sort === 'price_desc') list.sort((a, b) => startingPrice(b) - startingPrice(a))
    return list
  }, [items, sort])

  if (slug && !category) return loaded ? <NotFound /> : <Spinner full />

  return (
    <div>
      {/* Page header */}
      <section className="relative overflow-hidden bg-espresso">
        {category?.image_url && (
          <img src={category.image_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />
        )}
        <div className="absolute inset-0 bg-gradient-to-l from-espresso/90 via-espresso/70 to-espresso/40" />
        <div className="container-x relative py-12 sm:py-16">
          <nav className="mb-3 text-sm text-cream-200/70" aria-label="مسار التصفح">
            <Link to="/" className="hover:text-gold-300">الرئيسية</Link>
            <span className="mx-2">/</span>
            <span className="text-gold-200">{category ? category.name : 'المنتجات'}</span>
          </nav>
          <h1 className="font-display text-3xl font-bold text-white sm:text-5xl">
            {category ? category.name : q ? `نتايج البحث عن "${q}"` : 'كل المنتجات'}
          </h1>
          {category?.description && <p className="mt-3 max-w-xl text-lg text-cream-200/85">{category.description}</p>}
        </div>
      </section>

      <div className="container-x py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <NavLink
              to="/products"
              end
              className={({ isActive }) =>
                `shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition ${isActive && !q ? 'border-gold-500 bg-gold-500 text-white' : 'border-cream-200 bg-white hover:border-gold-300'}`
              }
            >
              الكل
            </NavLink>
            {categories.map((c) => (
              <NavLink
                key={c.id}
                to={`/category/${c.slug}`}
                className={({ isActive }) =>
                  `shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition ${isActive ? 'border-gold-500 bg-gold-500 text-white' : 'border-cream-200 bg-white hover:border-gold-300'}`
                }
              >
                {c.name}
              </NavLink>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm font-bold text-espresso-500">
            ترتيب:
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-full border border-cream-200 bg-white px-3 py-2 text-sm font-bold focus:border-gold-400 focus:outline-none">
              <option value="default">المقترح</option>
              <option value="price_asc">السعر: من الأقل</option>
              <option value="price_desc">السعر: من الأعلى</option>
            </select>
          </label>
        </div>

        {!sorted ? (
          <ProductGridSkeleton n={8} />
        ) : sorted.length ? (
          <>
            <p className="mb-4 text-sm text-espresso-400">{sorted.length} منتج</p>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {sorted.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          </>
        ) : (
          <EmptyState icon={SearchX} title="مفيش منتجات هنا" text={q ? 'جرّب تدوّر بكلمة تانية' : 'هنضيف منتجات جديدة قريب'}>
            <Link to="/products" className="btn-gold">شوف كل المنتجات</Link>
          </EmptyState>
        )}
      </div>
    </div>
  )
}
