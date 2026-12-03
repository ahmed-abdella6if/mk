import { Link } from 'react-router-dom'
import { Award, Gift, Leaf, Star, Truck, Coffee, Heart, ShieldCheck } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import { Logo, useSeo } from '../components/ui'

const ICONS = { leaf: Leaf, award: Award, truck: Truck, gift: Gift, coffee: Coffee, heart: Heart, shield: ShieldCheck, star: Star }

export default function About() {
  const { s, categories } = useSite()
  const a = s('about')
  const why = s('why').items || []
  useSeo('عن MK', 'حكاية MK Coffee & Nuts')
  return (
    <div>
      <section className="bg-espresso py-16 text-center text-white sm:py-20">
        <div className="container-x">
          <div className="mx-auto mb-6 inline-block rounded-3xl bg-cream p-4"><Logo className="h-20 w-auto" /></div>
          <h1 className="font-display text-4xl font-bold sm:text-5xl">{a.title || 'عن MK'}</h1>
          <p className="mt-3 font-latin text-lg tracking-[.3em] text-gold-300">COFFEE & NUTS</p>
        </div>
      </section>
      <section className="container-x grid items-center gap-10 py-16 lg:grid-cols-2">
        <div className="space-y-4 text-lg leading-loose text-espresso-600">
          {String(a.body || '').split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
          <Link to="/products" className="btn-gold mt-4">اكتشف منتجاتنا</Link>
        </div>
        {a.image_url && <img src={a.image_url} alt={a.title} className="w-full rounded-[2.5rem] object-cover shadow-lift" loading="lazy" />}
      </section>
      {why.length > 0 && (
        <section className="bg-cream-100/70 py-16">
          <div className="container-x grid grid-cols-2 gap-4 lg:grid-cols-4">
            {why.map((it, i) => {
              const Icon = ICONS[it.icon] || Star
              return (
                <div key={i} className="card p-6 text-center">
                  <Icon className="mx-auto mb-3 text-gold-500" size={32} strokeWidth={1.6} />
                  <h3 className="font-display text-lg font-bold">{it.title}</h3>
                  <p className="mt-1 text-sm text-espresso-500">{it.text}</p>
                </div>
              )
            })}
          </div>
        </section>
      )}
      <section className="container-x py-16">
        <h2 className="section-title mb-8 text-center">منتجاتنا</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => (
            <Link key={c.id} to={`/category/${c.slug}`} className="group card overflow-hidden text-center">
              <img src={c.image_url} alt={c.name} className="aspect-square w-full object-cover transition group-hover:scale-105" loading="lazy" />
              <p className="p-3 font-display font-bold">{c.name}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
