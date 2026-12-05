import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Plus, Scale, Tag, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { egp, PRODUCT_STATUS, slugify, unitPrice, weightLabel } from '../lib/format'
import { Spinner } from '../components/ui'
import { Field, GalleryField, Panel, SaveBar, Toggle, useSaver } from './kit'

const EMPTY = {
  name: '',
  slug: '',
  category_id: '',
  short_description: '',
  description: '',
  product_type: 'weight',
  price_per_100g: '',
  fixed_price: '',
  compare_at_price: '',
  price_in: '',
  sale_in: '',
  allow_custom_weight: false,
  min_custom_weight: 50,
  max_custom_weight: 5000,
  custom_weight_step: 50,
  status: 'available',
  badge: '',
  is_visible: true,
  is_featured: false,
  is_best_seller: false,
  sort_order: 0,
}
const DEFAULT_WEIGHTS = [100, 200, 300, 400, 500, 1000]

/** Price + optional discounted price, with a live "% off" preview. */
function PriceFields({ p, set, unit }) {
  const orig = Number(p.price_in)
  const sale = Number(p.sale_in)
  const valid = String(p.sale_in).trim() !== '' && sale > 0 && orig > 0 && sale < orig
  const bad = String(p.sale_in).trim() !== '' && !valid
  return (
    <div className="max-w-md">
      <div className="grid grid-cols-2 gap-4">
        <Field label={`السعر ${unit} (ج.م) *`}>
          <input className="input" type="number" min="0" step="0.5" inputMode="decimal" value={p.price_in} onChange={set('price_in')} />
        </Field>
        <Field label="السعر بعد الخصم" hint="اختياري — سيبه فاضي لو مفيش خصم">
          <input className={`input ${bad ? 'border-rose-400' : ''}`} type="number" min="0" step="0.5" inputMode="decimal" value={p.sale_in} onChange={set('sale_in')} />
        </Field>
      </div>
      {valid && (
        <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          العميل هيشوف <b>{egp(sale)}</b> بدل <span className="line-through">{egp(orig)}</span> — خصم <b>{Math.round((1 - sale / orig) * 100)}%</b>
        </p>
      )}
      {bad && <p className="mt-3 text-sm font-bold text-rose-600">سعر الخصم لازم يكون أقل من السعر الأصلي</p>}
    </div>
  )
}

export default function ProductForm() {
  const { id } = useParams()
  const isNew = !id
  const nav = useNavigate()
  const [p, setP] = useState(isNew ? EMPTY : null)
  const [images, setImages] = useState([])
  const [weights, setWeights] = useState(isNew ? DEFAULT_WEIGHTS : [])
  const [newWeight, setNewWeight] = useState('')
  const [cats, setCats] = useState([])
  const [st, run] = useSaver()

  useEffect(() => {
    supabase.from('categories').select('id,name').order('sort_order').then(({ data }) => setCats(data || []))
    if (isNew) return
    supabase
      .from('products')
      .select('*, product_images(*), product_weight_options(*)')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return setP(false)
        const { product_images: imgs, product_weight_options: ws, ...rest } = data
        // the form shows "price" + optional "discounted price"; the DB keeps the selling price + compare_at_price
        const base = Number(rest.product_type === 'weight' ? rest.price_per_100g : rest.fixed_price) || 0
        const cmp = Number(rest.compare_at_price) || 0
        const onSale = cmp > base && base > 0
        setP({
          ...Object.fromEntries(Object.entries({ ...EMPTY, ...rest }).map(([k, v]) => [k, v ?? EMPTY[k] ?? ''])),
          price_in: onSale ? String(cmp) : base ? String(base) : '',
          sale_in: onSale ? String(base) : '',
        })
        setImages([...imgs].sort((a, b) => a.sort_order - b.sort_order))
        setWeights(ws.map((w) => w.grams).sort((a, b) => a - b))
      })
  }, [id, isNew])

  if (p === null) return <Spinner full />
  if (p === false) return <p className="py-10 text-center">المنتج مش موجود</p>

  const set = (k) => (e) => setP((x) => ({ ...x, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }))
  const isWeight = p.product_type === 'weight'

  const addWeight = () => {
    const g = parseInt(newWeight, 10)
    if (!g || g <= 0 || weights.includes(g)) return
    setWeights([...weights, g].sort((a, b) => a - b))
    setNewWeight('')
  }

  const save = () =>
    run(async () => {
      if (!p.name.trim()) throw new Error('اكتب اسم المنتج')
      const orig = Number(p.price_in)
      if (!(orig > 0)) throw new Error(isWeight ? 'اكتب سعر الـ 100 جرام' : 'اكتب سعر المنتج')
      const sale = String(p.sale_in).trim() === '' ? null : Number(p.sale_in)
      if (sale !== null && !(sale > 0 && sale < orig)) throw new Error('سعر الخصم لازم يكون أقل من السعر الأصلي (أو سيبه فاضي)')
      const selling = sale ?? orig
      if (isWeight && !weights.length && !p.allow_custom_weight) throw new Error('ضيف وزن واحد على الأقل أو فعّل الوزن المخصص')
      const row = {
        name: p.name.trim(),
        slug: (p.slug || slugify(p.name)).trim(),
        category_id: p.category_id || null,
        short_description: p.short_description || null,
        description: p.description || null,
        product_type: p.product_type,
        price_per_100g: isWeight ? selling : null,
        fixed_price: !isWeight ? selling : null,
        compare_at_price: sale !== null ? orig : null,
        allow_custom_weight: isWeight && !!p.allow_custom_weight,
        min_custom_weight: Number(p.min_custom_weight) || 50,
        max_custom_weight: Number(p.max_custom_weight) || 5000,
        custom_weight_step: Number(p.custom_weight_step) || 50,
        status: p.status,
        badge: p.badge || null,
        is_visible: !!p.is_visible,
        is_featured: !!p.is_featured,
        is_best_seller: !!p.is_best_seller,
        sort_order: Number(p.sort_order) || 0,
      }
      let pid = id
      if (isNew) {
        const { data, error } = await supabase.from('products').insert(row).select('id').single()
        if (error) throw new Error(error.code === '23505' ? 'الرابط (slug) مستخدم قبل كده، غيّره' : error.message)
        pid = data.id
      } else {
        const { error } = await supabase.from('products').update(row).eq('id', id)
        if (error) throw new Error(error.code === '23505' ? 'الرابط (slug) مستخدم قبل كده، غيّره' : error.message)
      }
      // images
      let r = await supabase.from('product_images').delete().eq('product_id', pid)
      if (r.error) throw r.error
      if (images.length) {
        r = await supabase.from('product_images').insert(images.map((im, i) => ({ product_id: pid, url: im.url, alt: im.alt || row.name, sort_order: i })))
        if (r.error) throw r.error
      }
      // weights
      r = await supabase.from('product_weight_options').delete().eq('product_id', pid)
      if (r.error) throw r.error
      if (isWeight && weights.length) {
        r = await supabase.from('product_weight_options').insert(weights.map((g, i) => ({ product_id: pid, grams: g, sort_order: i })))
        if (r.error) throw r.error
      }
      if (isNew) nav(`/admin/products/${pid}`, { replace: true })
    })

  return (
    <div>
      <Link to="/admin/products" className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-espresso-500 hover:text-gold-700">
        <ArrowRight size={16} /> رجوع للمنتجات
      </Link>
      <h1 className="mb-6 font-display text-2xl font-bold sm:text-3xl">{isNew ? 'منتج جديد' : `تعديل: ${p.name}`}</h1>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="البيانات الأساسية">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="اسم المنتج *" className="sm:col-span-2">
                <input className="input" value={p.name} onChange={set('name')} />
              </Field>
              <Field label="القسم">
                <select className="input" value={p.category_id || ''} onChange={set('category_id')}>
                  <option value="">بدون قسم</option>
                  {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="الرابط (slug)" hint="بيظهر في لينك المنتج. سيبه فاضي يتعمل تلقائي.">
                <input className="input" dir="ltr" value={p.slug} onChange={set('slug')} placeholder="french-coffee" />
              </Field>
              <Field label="وصف قصير" className="sm:col-span-2">
                <input className="input" value={p.short_description} onChange={set('short_description')} />
              </Field>
              <Field label="الوصف الكامل" className="sm:col-span-2">
                <textarea className="input" rows={5} value={p.description} onChange={set('description')} />
              </Field>
            </div>
          </Panel>

          <Panel title="الصور">
            <GalleryField value={images} onChange={setImages} />
          </Panel>

          <Panel title="نوع المنتج والسعر">
            <div className="mb-5 grid gap-3 sm:grid-cols-2">
              {[
                { v: 'weight', icon: Scale, t: 'منتج بالوزن', d: 'سعر لكل 100 جرام، والعميل بيختار الوزن' },
                { v: 'fixed', icon: Tag, t: 'منتج بسعر ثابت', d: 'بوكسات، باكدجات وهدايا جاهزة' },
              ].map((o) => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => setP((x) => ({ ...x, product_type: o.v }))}
                  className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-start transition ${p.product_type === o.v ? 'border-gold-500 bg-gold-50' : 'border-cream-200 hover:border-gold-200'}`}
                >
                  <o.icon className="mt-0.5 shrink-0 text-gold-600" />
                  <span><b className="block">{o.t}</b><span className="text-sm text-espresso-500">{o.d}</span></span>
                </button>
              ))}
            </div>

            {isWeight ? (
              <div className="space-y-5">
                <PriceFields p={p} set={set} unit="لكل 100 جرام" />
                <div>
                  <p className="label">الأوزان المتاحة</p>
                  <div className="flex flex-wrap gap-2">
                    {weights.map((g) => (
                      <span key={g} className="inline-flex items-center gap-2 rounded-xl border border-cream-200 bg-cream-100/60 py-1.5 pe-2 ps-3 text-sm">
                        <b>{weightLabel(g)}</b>
                        <span className="text-espresso-400">{egp(unitPrice({ product_type: 'weight', price_per_100g: Number(p.sale_in) || Number(p.price_in) }, g))}</span>
                        <button type="button" onClick={() => setWeights(weights.filter((w) => w !== g))} className="text-espresso-400 hover:text-rose-600" aria-label="حذف"><X size={15} /></button>
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 flex max-w-xs gap-2">
                    <input className="input py-2" type="number" min="1" placeholder="الوزن بالجرام" value={newWeight} onChange={(e) => setNewWeight(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addWeight())} />
                    <button type="button" className="btn-outline px-4 py-2" onClick={addWeight}><Plus size={16} /> ضيف</button>
                  </div>
                </div>
                <div className="rounded-2xl bg-cream-100/70 p-4">
                  <Toggle checked={p.allow_custom_weight} onChange={set('allow_custom_weight')} label="السماح للعميل يكتب وزن مخصص (مثلاً 150 أو 250 جرام)" />
                  {p.allow_custom_weight && (
                    <div className="mt-4 grid grid-cols-3 gap-3">
                      <Field label="أقل وزن"><input className="input py-2" type="number" value={p.min_custom_weight} onChange={set('min_custom_weight')} /></Field>
                      <Field label="أكبر وزن"><input className="input py-2" type="number" value={p.max_custom_weight} onChange={set('max_custom_weight')} /></Field>
                      <Field label="بمضاعفات"><input className="input py-2" type="number" value={p.custom_weight_step} onChange={set('custom_weight_step')} /></Field>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <PriceFields p={p} set={set} unit="للقطعة" />
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="الحالة والظهور">
            <Field label="حالة المنتج">
              <div className="grid gap-2">
                {Object.entries(PRODUCT_STATUS).map(([v, m]) => (
                  <label key={v} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${p.status === v ? 'border-gold-500 bg-gold-50' : 'border-cream-200'}`}>
                    <input type="radio" name="status" checked={p.status === v} onChange={() => setP((x) => ({ ...x, status: v }))} className="accent-gold-500" />
                    <span className={`chip ${m.cls}`}>{m.label}</span>
                  </label>
                ))}
              </div>
            </Field>
            <p className="mt-2 text-xs text-espresso-400">"قريباً" بيعرض المنتج من غير زرار شراء. لما تغيّره لـ "متاح" الشراء بيظهر تلقائي.</p>
            <div className="mt-5 space-y-3">
              <Toggle checked={p.is_visible} onChange={set('is_visible')} label="ظاهر في الموقع" />
              <Toggle checked={p.is_featured} onChange={set('is_featured')} label="منتج مميز (في الرئيسية)" />
              <Toggle checked={p.is_best_seller} onChange={set('is_best_seller')} label="من الأكثر مبيعاً" />
            </div>
          </Panel>
          <Panel title="إضافات">
            <div className="space-y-4">
              <Field label="شارة على المنتج" hint="مثال: جديد، الأكثر طلباً، عرض خاص">
                <input className="input" value={p.badge} onChange={set('badge')} />
              </Field>
              <Field label="ترتيب العرض" hint="الأصغر بيظهر الأول">
                <input className="input" type="number" value={p.sort_order} onChange={set('sort_order')} />
              </Field>
            </div>
          </Panel>
        </div>
      </div>
      <SaveBar {...st} onSave={save} label={isNew ? 'إضافة المنتج' : 'حفظ التغييرات'} />
    </div>
  )
}
