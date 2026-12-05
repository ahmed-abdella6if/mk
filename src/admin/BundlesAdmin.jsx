import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Tag, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { egp } from '../lib/format'
import { BUNDLE_SELECT, bundleImage, bundleItemLabel, isBundleExpired, quoteBundle, savingLabel, sortedBundleItems } from '../lib/bundles'
import { EmptyState, Spinner } from '../components/ui'
import { PageHeader, Toggle } from './kit'

export default function BundlesAdmin() {
  const [rows, setRows] = useState(null)

  const load = () =>
    supabase
      .from('bundles')
      .select(BUNDLE_SELECT)
      .order('sort_order')
      .order('created_at')
      .then(({ data }) => setRows(data || []))
  useEffect(() => {
    load()
  }, [])

  const patch = async (id, v) => {
    setRows((r) => r.map((b) => (b.id === id ? { ...b, ...v } : b)))
    const { error } = await supabase.from('bundles').update(v).eq('id', id)
    if (error) {
      alert('حصل خطأ في الحفظ')
      load()
    }
  }

  const remove = async (b) => {
    if (!confirm(`حذف العرض "${b.name}"؟ الطلبات القديمة مش هتتأثر.`)) return
    const { error } = await supabase.from('bundles').delete().eq('id', b.id)
    if (error) return alert(error.message)
    setRows((r) => r.filter((x) => x.id !== b.id))
  }

  const move = async (i, d) => {
    const j = i + d
    if (j < 0 || j >= rows.length) return
    const n = [...rows]
    ;[n[i], n[j]] = [n[j], n[i]]
    setRows(n)
    await Promise.all(n.map((b, k) => supabase.from('bundles').update({ sort_order: k }).eq('id', b.id)))
  }

  if (!rows) return <Spinner full />

  return (
    <div>
      <PageHeader title="العروض والباقات" subtitle="اجمع كذا منتج بأوزانهم في باقة واحدة بخصم">
        <Link to="/admin/offers/new" className="btn-gold"><Plus size={18} /> عرض جديد</Link>
      </PageHeader>

      {!rows.length ? (
        <EmptyState icon={Tag} title="لسه مفيش عروض" text="اعمل أول باقة: اختار المنتجات والأوزان وحدد الخصم">
          <Link to="/admin/offers/new" className="btn-gold"><Plus size={18} /> عرض جديد</Link>
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {rows.map((b, i) => {
            const q = quoteBundle(b)
            const expired = isBundleExpired(b)
            const problem = !q.available && b.is_visible && !expired
            return (
              <div key={b.id} className="rounded-2xl border border-cream-200 bg-white p-3 sm:flex sm:items-center sm:gap-4">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="flex shrink-0 flex-col">
                    <button onClick={() => move(i, -1)} className="grid h-8 w-8 place-items-center rounded hover:bg-cream-100" aria-label="لفوق"><ArrowUp size={15} /></button>
                    <button onClick={() => move(i, 1)} className="grid h-8 w-8 place-items-center rounded hover:bg-cream-100" aria-label="لتحت"><ArrowDown size={15} /></button>
                  </div>
                  <img src={bundleImage(b)} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/admin/offers/${b.id}`} className="font-display text-base font-bold leading-snug hover:text-gold-700 sm:text-lg">{b.name}</Link>
                    <p className="mt-0.5 line-clamp-2 text-xs text-espresso-500">
                      {sortedBundleItems(b).map((it) => bundleItemLabel({ name: it.product?.name || 'منتج محذوف', weight_grams: it.weight_grams, quantity: it.quantity })).join(' + ')}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
                      <span className="text-espresso-400 line-through">{egp(q.original)}</span>
                      <span className="font-bold text-gold-700">{egp(q.price)}</span>
                      {q.saving > 0 && <span className="chip bg-emerald-100 text-emerald-800">{savingLabel(q)}</span>}
                      {expired && <span className="chip bg-cream-200 text-espresso-600">انتهى</span>}
                      {problem && <span className="chip bg-rose-100 text-rose-800">فيه منتج مش متاح</span>}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-0.5 sm:hidden">
                    <Link to={`/admin/offers/${b.id}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-gold-50" aria-label="تعديل"><Pencil size={17} /></Link>
                    <button onClick={() => remove(b)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-rose-50 hover:text-rose-600" aria-label="حذف"><Trash2 size={17} /></button>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-4 border-t border-cream-100 pt-3 sm:mt-0 sm:shrink-0 sm:border-0 sm:pt-0">
                  <Toggle checked={b.is_visible} onChange={(v) => patch(b.id, { is_visible: v })} label="ظاهر في الموقع" />
                  <a href={`/offer/${b.slug}`} target="_blank" rel="noopener noreferrer" className="ms-auto inline-flex items-center gap-1 text-sm font-bold text-gold-700 sm:ms-0">
                    <ExternalLink size={15} /> صفحة العرض
                  </a>
                  <div className="hidden gap-1 sm:flex">
                    <Link to={`/admin/offers/${b.id}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-gold-50 hover:text-gold-700" aria-label="تعديل"><Pencil size={17} /></Link>
                    <button onClick={() => remove(b)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-rose-50 hover:text-rose-600" aria-label="حذف"><Trash2 size={17} /></button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
