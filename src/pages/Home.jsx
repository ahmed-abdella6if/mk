import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, Award, Gift, Leaf, Star, Truck, Coffee, Heart, ShieldCheck } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import { fetchProducts } from '../lib/api'
import ProductCard, { ProductGridSkeleton } from '../components/ProductCard'
import BundleCard from '../components/BundleCard'
import { fetchBundles } from '../lib/bundles'
import { SectionHeading, useSeo } from '../components/ui'
import { SocialLinks } from '../components/StoreLayout'

const ICONS = { leaf: Leaf, award: Award, truck: Truck, gift: Gift, coffee: Coffee, heart: Heart, shield: ShieldCheck, star: Star }

const heroImages = (h) =>
  (h.images?.length ? h.images.map((i) => i.url) : h.image_url ? [h.image_url] : []).filter(Boolean)

function HeroSlider({ images }) {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const touch = useRef(null)
  const n = images.length

  useEffect(() => {
    if (n < 2 || paused) return
    const t = setInterval(() => setI((x) => (x + 1) % n), 4500)
    return () => clearInterval(t)
  }, [n, paused])
  useEffect(() => {
    if (i >= n) setI(0)
  }, [i, n])

  if (!n) return null
  const go = (d) => setI((x) => (x + d + n) % n)

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return
        const dx = e.changedTouches[0].clientX - touch.current
        touch.current = null
        // RTL: swiping left shows the previous photo, swiping right the next
        if (Math.abs(dx) > 40) go(dx > 0 ? 1 : -1)
      }}
    >
      <div className="absolute -bottom-3 -end-3 top-3 start-3 border-2 border-gold-300 sm:-bottom-5 sm:-end-5 sm:top-5 sm:start-5" aria-hidden="true" />
      <div className="relative aspect-square overflow-hidden bg-cream-100 shadow-lift" aria-roledescription="carousel" aria-label="صور MK">
        {images.map((src, k) => (
          <img
            key={src}
            src={src}
            alt={k === i ? 'منتجات MK' : ''}
            aria-hidden={k !== i}
            fetchpriority={k === 0 ? 'high' : undefined}
            loading={k === 0 ? 'eager' : 'lazy'}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${k === i ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}
        {n > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="الصورة اللي قبلها"
              className="absolute start-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-espresso shadow-soft backdrop-blur transition hover:bg-white"
            >
              <ChevronRight size={22} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="الصورة اللي بعدها"
              className="absolute end-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-espresso shadow-soft backdrop-blur transition hover:bg-white"
            >
              <ChevronLeft size={22} />
            </button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-espresso/35 px-2.5 py-1.5 backdrop-blur-sm">
              {images.map((src, k) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setI(k)}
                  aria-label={`صورة ${k + 1}`}
                  aria-current={k === i}
                  className={`h-2 rounded-full transition-all ${k === i ? 'w-6 bg-gold-500' : 'w-2 bg-white/80'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Hero() {
  const { s } = useSite()
  const h = s('hero')
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,#F5EAD3_0%,transparent_55%),radial-gradient(ellipse_at_bottom_right,#EFE4D2_0%,transparent_50%)]" />
      <div className="container-x grid items-center gap-8 py-10 lg:grid-cols-2 lg:gap-12 lg:py-20">
        <div className="order-2 animate-fadeUp text-center lg:order-1 lg:text-start">
          {h.eyebrow && (
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold-200 bg-white/70 px-4 py-1.5 font-latin text-sm font-semibold tracking-[.2em] text-gold-600">
              {h.eyebrow}
            </span>
          )}
          <h1 className="font-display text-4xl font-bold leading-[1.25] text-espresso sm:text-5xl lg:text-6xl">
            {h.title}
          </h1>
          {h.subtitle && <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-espresso-500 lg:mx-0">{h.subtitle}</p>}
          <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            {h.cta_text && (
              <Link to={h.cta_link || '/products'} className="btn-gold px-8 py-4 text-lg">
                {h.cta_text} <ArrowLeft size={20} />
              </Link>
            )}
            {h.secondary_cta_text && (
              <Link to={h.secondary_cta_link || '/products'} className="btn-outline px-7 py-4 text-lg">
                {h.secondary_cta_text}
              </Link>
            )}
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm font-bold text-espresso-500 lg:justify-start">
            <span className="flex items-center gap-2"><Truck size={18} className="text-gold-500" /> توصيل لكل مصر</span>
            <span className="flex items-center gap-2"><ShieldCheck size={18} className="text-gold-500" /> الدفع عند الاستلام</span>
            <span className="flex items-center gap-2"><Leaf size={18} className="text-gold-500" /> طازة كل يوم</span>
          </div>
        </div>
        <div className="relative order-1 mx-auto w-full max-w-md lg:order-2 lg:max-w-none">
          <HeroSlider images={heroImages(h)} />
        </div>
      </div>
    </section>
  )
}

function Categories() {
  const { categories, section } = useSite()
  const sec = section('categories')
  if (!categories.length) return null
  return (
    <section className="container-x py-14">
      <SectionHeading title={sec?.title || 'الأقسام'} subtitle={sec?.subtitle} />
      <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
        {categories.map((c, i) => (
          <Link
            key={c.id}
            to={`/category/${c.slug}`}
            className="group relative w-[42%] shrink-0 animate-fadeUp snap-start overflow-hidden rounded-[2rem] bg-white shadow-soft transition hover:-translate-y-1 hover:shadow-lift sm:w-auto"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <div className="aspect-[4/5] overflow-hidden">
              <img src={c.image_url || '/logo.png'} alt={c.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-espresso/85 via-espresso/40 to-transparent p-4 pt-12 text-center">
              <h3 className="font-display text-xl font-bold text-white">{c.name}</h3>
              <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-gold-200 opacity-90 transition group-hover:gap-2">
                تسوّق دلوقتي <ArrowLeft size={14} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

function ProductSection({ sectionKey, query, linkTo, tinted }) {
  const { section } = useSite()
  const sec = section(sectionKey)
  const [items, setItems] = useState(null)
  useEffect(() => {
    fetchProducts(query).then(setItems).catch(() => setItems([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (items && !items.length) return null
  return (
    <section className={tinted ? 'bg-cream-100/70 py-14' : 'py-14'}>
      <div className="container-x">
        <SectionHeading
          title={sec?.title}
          subtitle={sec?.subtitle}
          action={
            <Link to={linkTo} className="inline-flex items-center gap-1 font-bold text-gold-700 hover:gap-2">
              شوف الكل <ArrowLeft size={18} />
            </Link>
          }
        />
        {!items ? (
          <ProductGridSkeleton />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        )}
      </div>
    </section>
  )
}

function OffersSection() {
  const { section } = useSite()
  const sec = section('offers')
  const [items, setItems] = useState(null)
  useEffect(() => {
    fetchBundles({ limit: 6 }).then(setItems).catch(() => setItems([]))
  }, [])
  if (!items || !items.length) return null
  return (
    <section className="bg-gradient-to-b from-gold-50/70 to-transparent py-14">
      <div className="container-x">
        <SectionHeading
          title={sec?.title || 'العروض والباقات'}
          subtitle={sec?.subtitle}
          action={
            <Link to="/offers" className="inline-flex items-center gap-1 font-bold text-gold-700 hover:gap-2">
              كل العروض <ArrowLeft size={18} />
            </Link>
          }
        />
        <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-3">
          {items.map((b, i) => (
            <div key={b.id} className="flex w-[82%] shrink-0 snap-start sm:w-auto">
              <BundleCard bundle={b} index={i} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function GiftBoxes() {
  const { categories, section } = useSite()
  const sec = section('gift_boxes')
  const gift = categories.find((c) => c.slug === 'gift-boxes')
  const [items, setItems] = useState(null)
  useEffect(() => {
    if (gift) fetchProducts({ categoryId: gift.id, limit: 4 }).then(setItems).catch(() => setItems([]))
  }, [gift?.id])
  if (!gift) return null
  return (
    <section className="py-14">
      <div className="container-x">
        <div className="overflow-hidden rounded-[2.5rem] bg-espresso text-cream shadow-lift">
          <div className="grid lg:grid-cols-5">
            <div className="relative flex flex-col justify-center p-8 sm:p-12 lg:col-span-2">
              <Gift className="mb-4 text-gold-400" size={40} strokeWidth={1.5} />
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">{sec?.title || gift.name}</h2>
              <p className="mt-3 text-lg text-cream-200/80">{sec?.subtitle || gift.description}</p>
              <Link to={`/category/${gift.slug}`} className="btn-gold mt-7 self-start">
                كل البوكسات <ArrowLeft size={18} />
              </Link>
            </div>
            <div className="bg-cream-100/[.04] p-4 sm:p-8 lg:col-span-3">
              {!items ? (
                <ProductGridSkeleton n={2} />
              ) : items.length ? (
                <div className="grid grid-cols-2 gap-3 text-espresso sm:gap-5">
                  {items.slice(0, 2).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
                </div>
              ) : (
                <img src={gift.image_url} alt={gift.name} className="w-full rounded-3xl" loading="lazy" />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Banners() {
  const { banners } = useSite()
  if (!banners.length) return null
  return (
    <section className="container-x py-8">
      <div className={`grid gap-5 ${banners.length > 1 ? 'md:grid-cols-2' : ''}`}>
        {banners.map((b) => {
          const inner = (
            <div className="group relative flex min-h-[15rem] items-end overflow-hidden rounded-[2rem] bg-espresso shadow-soft sm:min-h-[18rem]">
              {b.image_url && <img src={b.image_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-105" />}
              <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/50 to-transparent" />
              <div className="relative p-6 sm:p-8">
                <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">{b.title}</h3>
                {b.subtitle && <p className="mt-1 text-cream-200">{b.subtitle}</p>}
                {b.button_text && (
                  <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-gold-500 px-5 py-2 text-sm font-bold text-white transition group-hover:gap-2">
                    {b.button_text} <ArrowLeft size={16} />
                  </span>
                )}
              </div>
            </div>
          )
          if (!b.link_url) return <div key={b.id}>{inner}</div>
          return /^https?:/.test(b.link_url) ? (
            <a key={b.id} href={b.link_url} target="_blank" rel="noopener noreferrer">{inner}</a>
          ) : (
            <Link key={b.id} to={b.link_url}>{inner}</Link>
          )
        })}
      </div>
    </section>
  )
}

function AboutBlock() {
  const { s } = useSite()
  const a = s('about')
  if (!a.title) return null
  return (
    <section className="container-x py-16">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        {a.image_url && (
          <div className="relative">
            <img src={a.image_url} alt={a.title} loading="lazy" className="aspect-[4/5] w-full rounded-[2.5rem] object-cover shadow-lift sm:aspect-[5/4] lg:aspect-[4/5]" />
            <div className="absolute -bottom-5 start-6 rounded-2xl bg-white px-6 py-4 shadow-lift">
              <span className="block font-latin text-3xl font-semibold text-gold-600">MK</span>
              <span className="text-sm font-bold text-espresso-500">Coffee & Nuts</span>
            </div>
          </div>
        )}
        <div>
          <span className="mb-2 block font-latin text-sm font-semibold uppercase tracking-[.25em] text-gold-500">Our Story</span>
          <h2 className="section-title">{a.title}</h2>
          <div className="mt-5 space-y-3 text-lg leading-loose text-espresso-500">
            {String(a.body || '').split('\n').filter(Boolean).slice(0, 3).map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <Link to="/about" className="btn-outline mt-7">اعرف أكتر عن MK</Link>
        </div>
      </div>
    </section>
  )
}

function Why() {
  const { s, section } = useSite()
  const sec = section('why')
  const items = s('why').items || []
  if (!items.length) return null
  return (
    <section className="bg-cream-100/70 py-16">
      <div className="container-x">
        <div className="mb-10 text-center">
          <h2 className="section-title">{sec?.title}</h2>
          {sec?.subtitle && <p className="mt-2 text-espresso-500">{sec.subtitle}</p>}
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map((it, i) => {
            const Icon = ICONS[it.icon] || Star
            return (
              <div key={i} className="card p-5 text-center transition hover:-translate-y-1 sm:p-7">
                <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-gold-50 text-gold-600 ring-1 ring-gold-200">
                  <Icon size={28} strokeWidth={1.6} />
                </div>
                <h3 className="font-display text-lg font-bold">{it.title}</h3>
                <p className="mt-1.5 text-sm text-espresso-500">{it.text}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function Reviews() {
  const { reviews, section } = useSite()
  const sec = section('reviews')
  if (!reviews.length) return null
  return (
    <section className="container-x py-16">
      <div className="mb-10 text-center">
        <h2 className="section-title">{sec?.title}</h2>
        {sec?.subtitle && <p className="mt-2 text-espresso-500">{sec.subtitle}</p>}
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:px-0">
        {reviews.map((r) => (
          <figure key={r.id} className="card w-[82%] shrink-0 snap-start p-6 md:w-auto">
            <div className="mb-3 flex gap-0.5 text-gold-500" aria-label={`${r.rating} من 5`}>
              {Array.from({ length: 5 }).map((_, i) => <Star key={i} size={18} fill={i < r.rating ? 'currentColor' : 'none'} />)}
            </div>
            <blockquote className="leading-relaxed text-espresso-600">“{r.body}”</blockquote>
            <figcaption className="mt-4 font-bold">
              {r.customer_name}
              {r.city && <span className="ms-2 text-sm font-normal text-espresso-400">— {r.city}</span>}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

function Social() {
  const { s, section } = useSite()
  const sec = section('social')
  const social = s('social')
  const contact = s('contact')
  if (!social.facebook && !social.instagram && !contact.whatsapp) return null
  return (
    <section className="container-x py-10">
      <div className="rounded-[2.5rem] border border-gold-200 bg-gradient-to-l from-gold-50 via-white to-gold-50 px-6 py-12 text-center">
        <h2 className="section-title">{sec?.title}</h2>
        {sec?.subtitle && <p className="mt-2 text-espresso-500">{sec.subtitle}</p>}
        <SocialLinks social={social} contact={contact} className="mt-6 justify-center" />
      </div>
    </section>
  )
}

export default function Home() {
  const { sections, sectionVisible } = useSite()
  useSeo(null)
  const map = {
    hero: <Hero />,
    categories: <Categories />,
    featured: <ProductSection sectionKey="featured" query={{ featured: true, limit: 8 }} linkTo="/products" />,
    offers: <OffersSection />,
    banners: <Banners />,
    best_sellers: <ProductSection sectionKey="best_sellers" query={{ bestSeller: true, limit: 8 }} linkTo="/products" tinted />,
    gift_boxes: <GiftBoxes />,
    about: <AboutBlock />,
    why: <Why />,
    reviews: <Reviews />,
    social: <Social />,
  }
  const order = sections.length ? sections.map((x) => x.key) : Object.keys(map)
  return <>{order.filter((k) => map[k] && sectionVisible(k)).map((k) => <div key={k}>{map[k]}</div>)}</>
}
