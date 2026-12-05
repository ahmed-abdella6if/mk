import { useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, ShoppingCart, Package, FolderTree, FileText, Image, Star, Truck, LogOut, Menu, X, ExternalLink, Home, Bell, Tag,
} from 'lucide-react'
import { NewOrderAlerts, NotificationsPanel } from './notifications'
import { PageHeader } from './kit'
import { supabase } from '../lib/supabase'
import { Logo, Spinner, useSeo } from '../components/ui'
import Login from './Login'
import Dashboard from './Dashboard'
import Orders from './Orders'
import OrderDetail from './OrderDetail'
import ProductsAdmin from './ProductsAdmin'
import ProductForm from './ProductForm'
import BundlesAdmin from './BundlesAdmin'
import BundleForm from './BundleForm'
import CategoriesAdmin from './CategoriesAdmin'
import ContentAdmin from './ContentAdmin'
import HomepageAdmin from './HomepageAdmin'
import BannersAdmin from './BannersAdmin'
import ReviewsAdmin from './ReviewsAdmin'
import DeliveryAdmin from './DeliveryAdmin'

const NAV = [
  { to: '/admin', end: true, icon: LayoutDashboard, label: 'الرئيسية' },
  { to: '/admin/orders', icon: ShoppingCart, label: 'الطلبات' },
  { to: '/admin/products', icon: Package, label: 'المنتجات' },
  { to: '/admin/offers', icon: Tag, label: 'العروض والباقات' },
  { to: '/admin/categories', icon: FolderTree, label: 'الأقسام' },
  { to: '/admin/homepage', icon: Home, label: 'الصفحة الرئيسية' },
  { to: '/admin/banners', icon: Image, label: 'البانرات' },
  { to: '/admin/reviews', icon: Star, label: 'آراء العملاء' },
  { to: '/admin/delivery', icon: Truck, label: 'الشحن' },
  { to: '/admin/content', icon: FileText, label: 'محتوى الموقع' },
  { to: '/admin/notifications', icon: Bell, label: 'الإشعارات' },
]

const BOTTOM = [
  { to: '/admin', end: true, icon: LayoutDashboard, short: 'الرئيسية' },
  { to: '/admin/orders', icon: ShoppingCart, short: 'الطلبات' },
  { to: '/admin/products', icon: Package, short: 'المنتجات' },
  { to: '/admin/notifications', icon: Bell, short: 'الإشعارات' },
]

/** Use the admin manifest (opens on /admin/orders) so "Add to Home Screen" installs the dashboard. */
function useAdminManifest() {
  useEffect(() => {
    const link = document.querySelector('link[rel="manifest"]')
    const title = document.querySelector('meta[name="apple-mobile-web-app-title"]')
    const prev = [link?.getAttribute('href'), title?.getAttribute('content')]
    link?.setAttribute('href', '/admin.webmanifest')
    title?.setAttribute('content', 'MK Admin')
    // keep the service worker registered so push keeps working
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {})
    return () => {
      if (prev[0]) link?.setAttribute('href', prev[0])
      if (prev[1]) title?.setAttribute('content', prev[1])
    }
  }, [])
}

function Shell({ children, onLogout }) {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => setOpen(false), [loc.pathname])
  const side = (
    <nav className="flex h-full flex-col gap-1 p-3">
      <div className="mb-4 flex items-center gap-3 px-2 py-2">
        <div className="rounded-xl bg-cream p-1.5"><Logo className="h-10 w-auto" /></div>
        <div>
          <p className="font-display font-bold text-white">لوحة التحكم</p>
          <p className="text-xs text-cream-200/60">MK Admin</p>
        </div>
      </div>
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.end}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-bold transition ${
              isActive ? 'bg-gold-500 text-white' : 'text-cream-200/80 hover:bg-white/5 hover:text-white'
            }`
          }
        >
          <n.icon size={19} /> {n.label}
        </NavLink>
      ))}
      <div className="mt-auto space-y-1 border-t border-white/10 pt-3">
        <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-bold text-cream-200/80 hover:bg-white/5">
          <ExternalLink size={19} /> فتح الموقع
        </a>
        <button onClick={onLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 font-bold text-rose-300 hover:bg-white/5">
          <LogOut size={19} /> تسجيل خروج
        </button>
      </div>
    </nav>
  )
  return (
    <div className="min-h-screen bg-cream">
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 bg-espresso lg:block">{side}</aside>
      <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-cream-200 bg-white px-4 lg:hidden print:hidden">
        <button onClick={() => setOpen(true)} aria-label="القائمة" className="-ms-2 grid h-10 w-10 place-items-center"><Menu /></button>
        <span className="font-display font-bold">لوحة تحكم MK</span>
        <span className="w-10" />
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-espresso/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-72 max-w-[85vw] overflow-y-auto bg-espresso">
            <button onClick={() => setOpen(false)} className="absolute end-3 top-4 text-white" aria-label="إغلاق"><X /></button>
            {side}
          </aside>
        </div>
      )}
      <main className="px-4 pb-28 pt-5 sm:px-6 lg:ms-64 lg:px-8 lg:py-6">{children}</main>
      {/* Mobile bottom navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-cream-200 bg-white/95 backdrop-blur lg:hidden print:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {BOTTOM.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              `flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold ${isActive ? 'text-gold-700' : 'text-espresso-400'}`
            }
          >
            <n.icon size={22} /> {n.short}
          </NavLink>
        ))}
        <button onClick={() => setOpen(true)} className="flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold text-espresso-400">
          <Menu size={22} /> المزيد
        </button>
      </nav>
      <NewOrderAlerts />
    </div>
  )
}

export default function AdminApp() {
  const [session, setSession] = useState(undefined)
  const [isAdmin, setIsAdmin] = useState(undefined)
  const [setupOpen, setSetupOpen] = useState(false)
  useSeo('لوحة التحكم')
  useAdminManifest()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const check = async () => {
    const [{ data: a }, { data: open }] = await Promise.all([supabase.rpc('is_admin'), supabase.rpc('admin_setup_open')])
    setIsAdmin(!!a)
    setSetupOpen(!!open)
  }

  useEffect(() => {
    if (session === undefined) return
    if (!session) {
      setIsAdmin(false)
      supabase.rpc('admin_setup_open').then(({ data }) => setSetupOpen(!!data))
      return
    }
    setIsAdmin(undefined)
    check()
  }, [session === undefined ? 'loading' : session?.user?.id || 'anon'])

  const logout = () => supabase.auth.signOut()

  if (session === undefined || (session && isAdmin === undefined)) return <Spinner full />
  if (!session) return <Login setupOpen={setupOpen} />

  if (!isAdmin)
    return (
      <div className="grid min-h-screen place-items-center bg-cream p-4">
        <div className="card w-full max-w-md p-8 text-center">
          <Logo className="mx-auto mb-4 h-20 w-auto" />
          {setupOpen ? (
            <>
              <h1 className="font-display text-2xl font-bold">تفعيل حساب المدير</h1>
              <p className="mt-2 text-espresso-500">مفيش مدير متسجّل لسه. فعّل الحساب ده ({session.user.email}) كمدير للموقع.</p>
              <button
                className="btn-gold mt-6 w-full"
                onClick={async () => {
                  await supabase.rpc('claim_first_admin')
                  check()
                }}
              >
                فعّل كمدير
              </button>
            </>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold">مش مسموح</h1>
              <p className="mt-2 text-espresso-500">الحساب ده مش عنده صلاحية دخول لوحة التحكم.</p>
            </>
          )}
          <button className="btn-ghost mt-3 w-full" onClick={logout}>تسجيل خروج</button>
        </div>
      </div>
    )

  return (
    <Shell onLogout={logout}>
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<Orders />} />
        <Route path="orders/:id" element={<OrderDetail />} />
        <Route path="products" element={<ProductsAdmin />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="products/:id" element={<ProductForm />} />
        <Route path="offers" element={<BundlesAdmin />} />
        <Route path="offers/new" element={<BundleForm />} />
        <Route path="offers/:id" element={<BundleForm />} />
        <Route path="categories" element={<CategoriesAdmin />} />
        <Route path="homepage" element={<HomepageAdmin />} />
        <Route path="banners" element={<BannersAdmin />} />
        <Route path="reviews" element={<ReviewsAdmin />} />
        <Route path="delivery" element={<DeliveryAdmin />} />
        <Route path="content" element={<ContentAdmin />} />
        <Route
          path="notifications"
          element={
            <div>
              <PageHeader title="الإشعارات" subtitle="صوت وإشعار مع كل طلب جديد، حتى لو الموقع مقفول" />
              <NotificationsPanel />
            </div>
          }
        />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </Shell>
  )
}
