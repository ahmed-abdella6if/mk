import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { coverImage, discountPercent, egp, PRODUCT_STATUS } from '../lib/format'
import { Spinner } from '../components/ui'
import { PageHeader, Toggle } from './kit'

export default function ProductsAdmin() {
  const [rows, setRows] = useState(null)
  const [cats, setCats] = useState([])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')

  const load = () =>
    supabase
      .from('products')
      .select('*, category:categories(name), product_images(url,sort_order)')
      .order('sort_order')
      .order('created_at')
      .then(({ data }) => setRows(data || []))

  useEffect(() => {
    load()
    supabase.from('categories').select('id,name').order('sort_order').then(({ data }) => setCats(data || []))
  }, [])

  const patch = async (id, values) => {
    setRows((r) => r.map((p) => (p.id === id ? { ...p, ...values } : p)))
    const { error } = await supabase.from('products').update(values).eq('id', id)
    if (error) {
      alert(error.message)
      load()
    }
  }

  const remove = async (p) => {
    if (!confirm(`حذف "${p.name}" نهائياً؟ الطلبات القديمة هتفضل محتفظة باسم المنتج وسعره.`)) return
    const { error } = await supabase.from('products').delete().eq('id', p.id)
    if (error) return alert(error.message)
    setRows((r) => r.filter((x) => x.id !== p.id))
  }

  const filtered = useMemo(
    () => (rows || []).filter((p) => (!cat || p.category_id === cat) && (!q || p.name.includes(q.trim()))),
    [rows, q, cat],
  )

  const move = async (idx, dir) => {
    const list = [...filtered]
    const j = idx + dir
    if (j < 0 || j >= list.length) return
    ;[list[idx], list[j]] = [list[j], list[idx]]
    const updates = list.map((p, i) => ({ id: p.id, sort_order: i + 1 }))
    setRows((r) => r.map((p) => ({ ...p, sort_order: updates.find((u) => u.id === p.id)?.sort_order ?? p.sort_order })).sort((a, b) => a.sort_order - b.sort_order))
    await Promise.all(updates.map((u) => supabase.from('products').update({ sort_order: u.sort_order }).eq('id', u.id)))
  }

  if (!rows) return <Spinner full />

  return (
    <div>
      <PageHeader title="المنتجات" subtitle={`${rows.length} منتج`}>
        <Link to="/admin/products/new" className="btn-gold"><Plus size={18} /> منتج جديد</Link>
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-0 basis-full sm:basis-auto sm:flex-1">
          <Search size={17} className="absolute start-3 top-1/2 -translate-y-1/2 text-espresso-400" />
          <input className="input py-2.5 ps-10" placeholder="ابحث باسم المنتج" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-full py-2.5 sm:w-auto" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">كل الأقسام</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <div className="space-y-3">
        {filtered.map((p, i) => (
          <div key={p.id} className="rounded-2xl border border-cream-200 bg-white p-3 sm:flex sm:items-center sm:gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="flex shrink-0 flex-col">
                <button onClick={() => move(i, -1)} className="grid h-8 w-8 place-items-center rounded hover:bg-cream-100" aria-label="لفوق"><ArrowUp size={15} /></button>
                <button onClick={() => move(i, 1)} className="grid h-8 w-8 place-items-center rounded hover:bg-cream-100" aria-label="لتحت"><ArrowDown size={15} /></button>
              </div>
              <img src={coverImage(p)} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover sm:h-16 sm:w-16" />
              <div className="min-w-0 flex-1">
                <Link to={`/admin/products/${p.id}`} className="line-clamp-2 font-display text-base font-bold leading-snug hover:text-gold-700 sm:text-lg">{p.name}</Link>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  <span className="text-espresso-400">{p.category?.name || 'بدون قسم'}</span>
                  <span className="font-bold">{p.product_type === 'weight' ? `${egp(p.price_per_100g)} / 100جم` : egp(p.fixed_price)}</span>
                  {discountPercent(p) > 0 && (
                    <>
                      <span className="text-espresso-400 line-through">{egp(p.compare_at_price)}</span>
                      <span className="chip bg-rose-100 text-rose-700">خصم {discountPercent(p)}%</span>
                    </>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 gap-0.5 sm:hidden">
                <Link to={`/admin/products/${p.id}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-gold-50" aria-label="تعديل"><Pencil size={17} /></Link>
                <button onClick={() => remove(p)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-rose-50 hover:text-rose-600" aria-label="حذف"><Trash2 size={17} /></button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-cream-100 pt-3 sm:mt-0 sm:shrink-0 sm:border-0 sm:pt-0">
              <select
                value={p.status}
                onChange={(e) => patch(p.id, { status: e.target.value })}
                className={`rounded-full border-0 px-3 py-1.5 text-xs font-bold ${PRODUCT_STATUS[p.status].cls}`}
                aria-label="الحالة"
              >
                {Object.entries(PRODUCT_STATUS).map(([v, m]) => <option key={v} value={v}>{m.label}</option>)}
              </select>
              <Toggle checked={p.is_visible} onChange={(v) => patch(p.id, { is_visible: v })} label="ظاهر" />
              <Toggle checked={p.is_featured} onChange={(v) => patch(p.id, { is_featured: v })} label="مميز" />
              <Toggle checked={p.is_best_seller} onChange={(v) => patch(p.id, { is_best_seller: v })} label="الأكثر مبيعاً" />
              <div className="hidden gap-1 sm:flex">
                <Link to={`/admin/products/${p.id}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-gold-50 hover:text-gold-700" aria-label="تعديل"><Pencil size={17} /></Link>
                <button onClick={() => remove(p)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-rose-50 hover:text-rose-600" aria-label="حذف"><Trash2 size={17} /></button>
              </div>
            </div>
          </div>
        ))}
        {!filtered.length && <p className="rounded-2xl bg-white py-12 text-center text-espresso-400">مفيش منتجات</p>}
      </div>
    </div>
  )
}
