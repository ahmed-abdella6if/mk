import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Home, LayoutGrid, MapPin, Menu, Phone, Search, ShoppingBag, X, Info, MessageCircle, Tag } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import { useCart } from '../context/CartContext'
import { FacebookIcon, InstagramIcon, Logo, WhatsAppIcon } from './ui'
import { whatsappLink } from '../lib/format'

function AnnouncementBar() {
  const { s } = useSite()
  const a = s('announcement')
  if (!a.is_visible || !a.text) return null
  return (
    <div className="bg-espresso py-2 text-center text-xs font-medium tracking-wide text-gold-100 sm:text-sm">
      <div className="container-x">{a.text}</div>
    </div>
  )
}

function SearchBox({ onDone, autoFocus }) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (!q.trim()) return
    nav(`/products?q=${encodeURIComponent(q.trim())}`)
    setQ('')
    onDone?.()
  }
  return (
    <form onSubmit={submit} role="search" className="relative w-full">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="بتدوّر على إيه؟"
        aria-label="ابحث عن منتج"
        autoFocus={autoFocus}
        className="input rounded-full border-cream-200 bg-cream-100/60 py-2.5 pe-12 ps-5"
      />
      <button type="submit" aria-label="بحث" className="absolute inset-y-0 end-1 my-1 grid w-10 place-items-center rounded-full bg-gold-500 text-white">
        <Search size={17} />
      </button>
    </form>
  )
}

function Header() {
  const { categories } = useSite()
  const { count } = useCart()
  const [open, setOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const loc = useLocation()

  useEffect(() => {
    setOpen(false)
    setSearchOpen(false)
  }, [loc.pathname, loc.search])

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
  }, [open])

  const linkCls = ({ isActive }) =>
    `relative whitespace-nowrap py-2 text-[15px] font-bold transition hover:text-gold-600 ${isActive ? 'text-gold-600' : 'text-espresso-600'}`

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-300 ${
        scrolled ? 'border-cream-200 bg-cream/90 shadow-soft backdrop-blur-md' : 'border-transparent bg-cream'
      }`}
    >
      <div className="container-x flex h-16 items-center gap-4 lg:h-20">
        <button className="-ms-2 grid h-10 w-10 place-items-center rounded-full lg:hidden" aria-label="القائمة" onClick={() => setOpen(true)}>
          <Menu />
        </button>
        <Link to="/" className="shrink-0" aria-label="MK - الرئيسية">
          <Logo className="h-11 w-auto lg:h-14" />
        </Link>
        <nav className="hidden flex-1 items-center justify-center gap-5 lg:flex xl:gap-7" aria-label="الأقسام">
          <NavLink to="/" end className={linkCls}>الرئيسية</NavLink>
          <NavLink to="/products" end className={linkCls}>كل المنتجات</NavLink>
          <NavLink to="/offers" className={linkCls}>العروض</NavLink>
          {categories.map((c) => (
            <NavLink key={c.id} to={`/category/${c.slug}`} className={linkCls}>
              {c.name}
            </NavLink>
          ))}
          <span className="hidden gap-5 xl:flex xl:gap-7">
            <NavLink to="/about" className={linkCls}>عن MK</NavLink>
            <NavLink to="/contact" className={linkCls}>تواصل معانا</NavLink>
          </span>
        </nav>
        <div className="ms-auto flex items-center gap-1 lg:ms-0">
          <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream-100" aria-label="بحث" onClick={() => setSearchOpen((v) => !v)}>
            <Search size={21} />
          </button>
          <Link to="/cart" className="relative grid h-11 w-11 place-items-center rounded-full hover:bg-cream-100" aria-label={`السلة (${count})`}>
            <ShoppingBag size={21} />
            {count > 0 && (
              <span key={count} className="absolute end-0.5 top-0.5 grid h-5 min-w-5 animate-pop place-items-center rounded-full bg-gold-500 px-1 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
      {searchOpen && (
        <div className="container-x animate-fadeUp pb-4">
          <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
        </div>
      )}

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-50 lg:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
        <div className={`absolute inset-0 bg-espresso/40 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} onClick={() => setOpen(false)} />
        <aside
          className={`absolute inset-y-0 start-0 flex w-[86%] max-w-sm flex-col bg-cream shadow-lift transition-transform duration-300 ${
            open ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-cream-200 p-4">
            <Logo className="h-12 w-auto" />
            <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-cream-100" aria-label="إغلاق" onClick={() => setOpen(false)}>
              <X />
            </button>
          </div>
          <div className="p-4">
            <SearchBox onDone={() => setOpen(false)} />
          </div>
          <nav className="flex-1 overflow-y-auto px-2 pb-6">
            {[{ to: '/products', name: 'كل المنتجات' }, ...categories.map((c) => ({ to: `/category/${c.slug}`, name: c.name, img: c.image_url }))].map(
              (l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-2xl px-3 py-2.5 font-bold ${isActive ? 'bg-gold-50 text-gold-700' : 'hover:bg-cream-100'}`
                  }
                >
                  {l.img ? (
                    <img src={l.img} alt="" className="h-11 w-11 rounded-xl object-cover" loading="lazy" />
                  ) : (
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold-50 text-gold-600"><LayoutGrid size={20} /></span>
                  )}
                  {l.name}
                </NavLink>
              ),
            )}
            <NavLink to="/offers" className={({ isActive }) => `flex items-center gap-3 rounded-2xl px-3 py-2.5 font-bold ${isActive ? 'bg-gold-50 text-gold-700' : 'hover:bg-cream-100'}`}>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-rose-50 text-rose-600"><Tag size={20} /></span>
              العروض والباقات
            </NavLink>
            <div className="my-3 h-px bg-cream-200" />
            <NavLink to="/about" className="flex items-center gap-3 rounded-2xl px-3 py-3 font-bold hover:bg-cream-100"><Info size={20} className="text-gold-600" /> عن MK</NavLink>
            <NavLink to="/contact" className="flex items-center gap-3 rounded-2xl px-3 py-3 font-bold hover:bg-cream-100"><MessageCircle size={20} className="text-gold-600" /> تواصل معانا</NavLink>
          </nav>
        </aside>
      </div>
    </header>
  )
}

function MobileNav() {
  const { count } = useCart()
  const item = ({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-bold ${isActive ? 'text-gold-600' : 'text-espresso-500'}`
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-cream-200 bg-white/95 backdrop-blur lg:hidden" aria-label="تنقل سريع">
      <div className="flex">
        <NavLink to="/" end className={item}><Home size={21} />الرئيسية</NavLink>
        <NavLink to="/products" className={item}><LayoutGrid size={21} />المنتجات</NavLink>
        <NavLink to="/offers" className={item}><Tag size={21} />العروض</NavLink>
        <NavLink to="/cart" className={item}>
          <span className="relative">
            <ShoppingBag size={21} />
            {count > 0 && <span className="absolute -end-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold-500 px-1 text-[10px] text-white">{count}</span>}
          </span>
          السلة
        </NavLink>
        <NavLink to="/contact" className={item}><Phone size={21} />تواصل</NavLink>
      </div>
    </nav>
  )
}

function Footer() {
  const { s, categories } = useSite()
  const contact = s('contact')
  const social = s('social')
  const footer = s('footer')
  return (
    <footer className="mt-20 bg-espresso text-cream-200">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <div className="inline-block rounded-2xl bg-cream p-3"><Logo className="h-16 w-auto" /></div>
          <p className="leading-relaxed text-cream-200/80">{footer.about_text}</p>
        </div>
        <div>
          <h3 className="mb-4 text-lg font-bold text-gold-300">الأقسام</h3>
          <ul className="space-y-2.5">
            {categories.map((c) => (
              <li key={c.id}><Link className="transition hover:text-gold-300" to={`/category/${c.slug}`}>{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-lg font-bold text-gold-300">روابط مهمة</h3>
          <ul className="space-y-2.5">
            <li><Link className="hover:text-gold-300" to="/products">كل المنتجات</Link></li>
            <li><Link className="hover:text-gold-300" to="/offers">العروض والباقات</Link></li>
            <li><Link className="hover:text-gold-300" to="/about">عن MK</Link></li>
            <li><Link className="hover:text-gold-300" to="/contact">تواصل معانا</Link></li>
            <li><Link className="hover:text-gold-300" to="/cart">سلة المشتريات</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-lg font-bold text-gold-300">كلّمنا</h3>
          <ul className="space-y-3">
            {contact.phone && (
              <li>
                <a href={`tel:${contact.phone}`} className="flex items-center gap-2 hover:text-gold-300" dir="ltr">
                  <Phone size={17} className="text-gold-400" /> {contact.phone}
                </a>
              </li>
            )}
            {contact.address && (
              <li className="flex items-center gap-2"><MapPin size={17} className="shrink-0 text-gold-400" /> {contact.address}</li>
            )}
          </ul>
          <SocialLinks social={social} contact={contact} className="mt-5" dark />
        </div>
      </div>
      <div className="border-t border-white/10 py-5 pb-24 text-center text-sm text-cream-200/60 lg:pb-5">
        {footer.copyright}
      </div>
    </footer>
  )
}

export function SocialLinks({ social = {}, contact = {}, className = '', dark }) {
  const cls = dark
    ? 'grid h-11 w-11 place-items-center rounded-full border border-white/15 text-gold-200 transition hover:bg-gold-500 hover:text-white'
    : 'grid h-12 w-12 place-items-center rounded-full bg-white text-gold-600 shadow-soft transition hover:bg-gold-500 hover:text-white'
  return (
    <div className={`flex gap-3 ${className}`}>
      {social.facebook && (
        <a href={social.facebook} target="_blank" rel="noopener noreferrer" aria-label="فيسبوك MK" className={cls}><FacebookIcon /></a>
      )}
      {social.instagram && (
        <a href={social.instagram} target="_blank" rel="noopener noreferrer" aria-label="إنستجرام MK" className={cls}><InstagramIcon /></a>
      )}
      {contact.whatsapp && (
        <a href={whatsappLink(contact.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label="واتساب MK" className={cls}><WhatsAppIcon size={20} /></a>
      )}
    </div>
  )
}

function FloatingWhatsApp() {
  const { s } = useSite()
  const { pathname } = useLocation()
  const n = s('contact').whatsapp
  // keep the order summary on cart/checkout unobstructed
  if (!n || pathname === '/cart' || pathname === '/checkout') return null
  return (
    <a
      href={whatsappLink(n, 'أهلا MK، عايز أستفسر عن ')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="كلّمنا على واتساب"
      className="fixed bottom-20 end-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lift transition hover:scale-105 lg:bottom-6 lg:end-6"
    >
      <WhatsAppIcon size={30} />
    </a>
  )
}

function CartToast() {
  const { toast, setToast } = useCart()
  const t = useRef()
  useEffect(() => {
    if (!toast) return
    clearTimeout(t.current)
    t.current = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(t.current)
  }, [toast, setToast])
  if (!toast) return null
  return (
    <div className="fixed inset-x-3 top-20 z-50 mx-auto max-w-sm animate-fadeUp sm:inset-x-auto sm:end-6" role="status">
      <div className="card flex items-center gap-3 p-3 ring-1 ring-gold-200">
        <img src={toast.image} alt="" className="h-14 w-14 rounded-xl object-cover" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-emerald-700">اتضاف للسلة ✓</p>
          <p className="truncate text-sm text-espresso-500">{toast.name}</p>
        </div>
        <Link to="/cart" onClick={() => setToast(null)} className="btn-gold px-4 py-2 text-sm">السلة</Link>
      </div>
    </div>
  )
}

export default function StoreLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">تخطي للمحتوى</a>
      <AnnouncementBar />
      <Header />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <MobileNav />
      <FloatingWhatsApp />
      <CartToast />
    </div>
  )
}
