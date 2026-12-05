import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, ArrowRight, Plus, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { coverImage, egp, slugify, sortedWeights, unitPrice, weightLabel, PRODUCT_STATUS } from '../lib/format'
import { DISCOUNT_TYPES, quoteBundle, savingLabel } from '../lib/bundles'
import { Spinner } from '../components/ui'
import { Field, ImageField, Panel, SaveBar, Toggle, useSaver } from './kit'

const EMPTY = { name: '', description: '', badge: '', image_url: '', discount_type: 'percent', discount_value: '10', is_visible: true, ends_on: '' }
let seq = 0
const newRow = (product) => ({
  key: `r${++seq}`,
  product_id: product?.id || '',
  weight_grams: product?.product_type === 'weight' ? sortedWeights(product)[0] || 250 : null,
  quantity: 1,
})

const toDateInput = (iso) => (iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) : '')

export default function BundleForm() {
  const { id } = useParams()
  const isNew = !id
  const nav = useNavigate()
  const [b, setB] = useState(isNew ? EMPTY : null)
  const [rows, setRows] = useState([])
  const [products, setProducts] = useState(null)
  const [customKeys, setCustomKeys] = useState({})
  const [st, run] = useSaver()

  useEffect(() => {
    supabase
      .from('products')
      .select('*, product_images(url,sort_order), product_weight_options(grams)')
      .order('sort_order')
      .order('created_at')
      .then(({ data }) => setProducts(data || []))
    if (isNew) return
    supabase
      .from('bundles')
      .select('*, bundle_items(*)')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return setB(false)
        setB({
          name: data.name,
          description: data.description || '',
          badge: data.badge || '',
          image_url: data.image_url || '',
          discount_type: data.discount_type,
          discount_value: String(Number(data.discount_value)),
          is_visible: data.is_visible,
          ends_on: toDateInput(data.ends_at),
        })
        setRows(
          [...data.bundle_items]
            .sort((x, y) => x.sort_order - y.sort_order)
            .map((i) => ({ key: `r${++seq}`, product_id: i.product_id, weight_grams: i.weight_grams, quantity: i.quantity })),
        )
      })
  }, [id, isNew])

  const byId = useMemo(() => Object.fromEntries((products || []).map((p) => [p.id, p])), [products])

  // Weights saved on a bundle that are not one of the product's options show the custom field
  useEffect(() => {
    if (!products) return
    setCustomKeys((c) => {
      const n = { ...c }
      for (const r of rows) {
        const p = byId[r.product_id]
        if (p?.product_type === 'weight' && r.weight_grams && !sortedWeights(p).includes(r.weight_grams) && n[r.key] === undefined) n[r.key] = true
      }
      return n
    })
  }, [products, rows, byId])

  if (b === null || products === null) return <Spinner full />
  if (b === false) return <p className="py-10 text-center">العرض مش موجود</p>

  const set = (k) => (e) => setB((x) => ({ ...x, [k]: e?.target ? e.target.value : e }))
  const setRow = (key, v) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...v } : r)))

  const quote = quoteBundle({
    is_visible: true,
    discount_type: b.discount_type,
    discount_value: b.discount_value,
    bundle_items: rows.map((r, i) => ({ ...r, sort_order: i, product: byId[r.product_id] })),
  })
  const unavailable = rows.map((r) => byId[r.product_id]).filter((p) => p && (p.status !== 'available' || !p.is_visible))

  const save = () =>
    run(async () => {
      if (!b.name.trim()) throw new Error('اكتب اسم العرض')
      if (!rows.length) throw new Error('ضيف منتج واحد على الأقل')
      for (const r of rows) {
        const p = byId[r.product_id]
        if (!p) throw new Error('اختار المنتج في كل سطر')
        if (p.product_type === 'weight' && !(Number(r.weight_grams) > 0)) throw new Error(`اكتب وزن "${p.name}"`)
        if (!(Number(r.quantity) >= 1 && Number(r.quantity) <= 99)) throw new Error(`الكمية في "${p.name}" لازم من 1 لـ 99`)
      }
      const v = Number(b.discount_value)
      if (!(v >= 0)) throw new Error('اكتب قيمة الخصم')
      if (b.discount_type === 'percent' && v > 100) throw new Error('النسبة لازم تكون أقل من 100%')
      if (b.discount_type === 'price' && !(v > 0)) throw new Error('اكتب سعر الباقة')

      const row = {
        name: b.name.trim(),
        description: b.description.trim() || null,
        badge: b.badge.trim() || null,
        image_url: b.image_url.trim() || null,
        discount_type: b.discount_type,
        discount_value: v,
        is_visible: !!b.is_visible,
        ends_at: b.ends_on ? new Date(`${b.ends_on}T23:59:59+02:00`).toISOString() : null,
      }
      let bid = id
      if (isNew) {
        const { data, error } = await supabase
          .from('bundles')
          .insert({ ...row, slug: `${slugify(row.name)}-${Math.random().toString(36).slice(2, 6)}`, sort_order: 999 })
          .select('id')
          .single()
        if (error) throw error
        bid = data.id
      } else {
        const { error } = await supabase.from('bundles').update(row).eq('id', id)
        if (error) throw error
      }
      let r = await supabase.from('bundle_items').delete().eq('bundle_id', bid)
      if (r.error) throw r.error
      r = await supabase.from('bundle_items').insert(
        rows.map((x, i) => ({
          bundle_id: bid,
          product_id: x.product_id,
          weight_grams: byId[x.product_id].product_type === 'weight' ? Number(x.weight_grams) : null,
          quantity: Number(x.quantity),
          sort_order: i,
        })),
      )
      if (r.error) throw r.error
      if (isNew) nav(`/admin/offers/${bid}`, { replace: true })
    })

  const dt = DISCOUNT_TYPES.find((d) => d.v === b.discount_type)

  return (
    <div>
      <Link to="/admin/offers" className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-espresso-500 hover:text-gold-700">
        <ArrowRight size={16} /> رجوع للعروض
      </Link>
      <h1 className="mb-6 font-display text-2xl font-bold sm:text-3xl">{isNew ? 'عرض جديد' : `تعديل: ${b.name}`}</h1>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="منتجات الباقة">
            {!rows.length && <p className="mb-3 rounded-xl bg-cream-100 p-4 text-center text-sm text-espresso-500">ضيف المنتجات اللي في العرض، وحدد وزن وكمية كل واحد</p>}
            <ul className="space-y-3">
              {rows.map((r) => {
                const p = byId[r.product_id]
                const weights = p ? sortedWeights(p) : []
                const custom = !!customKeys[r.key]
                return (
                  <li key={r.key} className="rounded-2xl border border-cream-200 p-3">
                    <div className="flex items-center gap-3">
                      <img src={p ? coverImage(p) : '/logo.png'} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                      <select
                        className="input min-w-0 flex-1 py-2.5"
                        value={r.product_id}
                        aria-label="المنتج"
                        onChange={(e) => {
                          const np = byId[e.target.value]
                          setCustomKeys((c) => ({ ...c, [r.key]: false }))
                          setRow(r.key, { product_id: e.target.value, weight_grams: np?.product_type === 'weight' ? sortedWeights(np)[0] || 250 : null })
                        }}
                      >
                        <option value="">اختار منتج...</option>
                        {products.map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.name}{x.status !== 'available' ? ` (${PRODUCT_STATUS[x.status].label})` : ''}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-espresso-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="شيل المنتج"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                    {p && (
                      <div className="mt-3 flex flex-wrap items-end gap-3">
                        {p.product_type === 'weight' ? (
                          <Field label="الوزن" className="min-w-0 flex-1">
                            <div className="flex gap-2">
                              <select
                                className="input min-w-0 flex-1 py-2.5"
                                value={custom ? 'custom' : r.weight_grams || ''}
                                onChange={(e) => {
                                  if (e.target.value === 'custom') return setCustomKeys((c) => ({ ...c, [r.key]: true }))
                                  setCustomKeys((c) => ({ ...c, [r.key]: false }))
                                  setRow(r.key, { weight_grams: Number(e.target.value) })
                                }}
                              >
                                {weights.map((g) => <option key={g} value={g}>{weightLabel(g)}</option>)}
                                <option value="custom">وزن تاني...</option>
                              </select>
                              {custom && (
                                <div className="relative w-32 shrink-0">
                                  <input
                                    type="number"
                                    min="1"
                                    inputMode="numeric"
                                    className="input py-2.5 pe-12"
                                    value={r.weight_grams || ''}
                                    onChange={(e) => setRow(r.key, { weight_grams: parseInt(e.target.value, 10) || '' })}
                                    aria-label="الوزن بالجرام"
                                  />
                                  <span className="absolute end-3 top-1/2 -translate-y-1/2 text-sm text-espresso-400">جرام</span>
                                </div>
                              )}
                            </div>
                          </Field>
                        ) : (
                          <p className="min-w-0 flex-1 text-sm text-espresso-500">سعر ثابت: {egp(p.fixed_price)}</p>
                        )}
                        <Field label="الكمية" className="w-24 shrink-0">
                          <input
                            type="number"
                            min="1"
                            max="99"
                            inputMode="numeric"
                            className="input py-2.5"
                            value={r.quantity}
                            onChange={(e) => setRow(r.key, { quantity: parseInt(e.target.value, 10) || '' })}
                          />
                        </Field>
                        <p className="w-full text-sm text-espresso-500 sm:w-auto sm:pb-3">
                          = <b className="text-espresso">{egp(unitPrice(p, r.weight_grams) * (Number(r.quantity) || 0))}</b>
                        </p>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
            <button type="button" onClick={() => setRows((rs) => [...rs, newRow()])} className="btn-outline mt-3 w-full py-3">
              <Plus size={18} /> إضافة منتج للباقة
            </button>
          </Panel>

          <Panel title="الخصم">
            <div className="grid grid-cols-3 gap-2">
              {DISCOUNT_TYPES.map((d) => (
                <button
                  key={d.v}
                  type="button"
                  onClick={() => setB((x) => ({ ...x, discount_type: d.v, discount_value: d.v === 'price' ? String(Math.round(quote.original * 0.9) || '') : x.discount_type === 'price' ? '10' : x.discount_value }))}
                  className={`rounded-xl border-2 px-2 py-2.5 text-sm font-bold transition ${b.discount_type === d.v ? 'border-gold-500 bg-gold-50 text-gold-800' : 'border-cream-200 hover:border-gold-200'}`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <Field label={b.discount_type === 'percent' ? 'النسبة %' : 'المبلغ بالجنيه'} hint={dt?.hint} className="mt-4 max-w-xs">
              <input type="number" min="0" inputMode="decimal" className="input" value={b.discount_value} onChange={set('discount_value')} />
            </Field>
          </Panel>

          <Panel title="بيانات العرض">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="اسم العرض *" className="sm:col-span-2">
                <input className="input" value={b.name} onChange={set('name')} placeholder="مثلاً: باقة القهوة والمكسرات" />
              </Field>
              <Field label="وصف قصير" className="sm:col-span-2">
                <textarea className="input min-h-[80px]" value={b.description} onChange={set('description')} />
              </Field>
              <Field label="شارة (اختياري)" hint="بتظهر على الصورة، مثلاً: عرض رمضان">
                <input className="input" value={b.badge} onChange={set('badge')} />
              </Field>
              <Field label="العرض ينتهي يوم (اختياري)" hint="سيبه فاضي لو العرض مفتوح">
                <input type="date" className="input" value={b.ends_on} onChange={set('ends_on')} />
              </Field>
              <div className="sm:col-span-2">
                <ImageField value={b.image_url} onChange={set('image_url')} folder="offers" label="صورة العرض (اختياري — لو فاضية هتظهر صور المنتجات)" />
              </div>
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="سعر الباقة" className="lg:sticky lg:top-6">
            <dl className="space-y-2.5">
              <div className="flex justify-between text-espresso-500"><dt>مجموع المنتجات</dt><dd className="line-through">{egp(quote.original)}</dd></div>
              <div className="flex justify-between text-emerald-700"><dt>الخصم</dt><dd className="font-bold">- {egp(quote.saving)}</dd></div>
              <div className="flex items-center justify-between border-t border-cream-200 pt-3">
                <dt className="font-bold">سعر الباقة</dt>
                <dd className="font-display text-2xl font-bold text-gold-700">{egp(quote.price)}</dd>
              </div>
            </dl>
            {quote.saving > 0 && <p className="mt-3 rounded-xl bg-emerald-50 p-2.5 text-center text-sm font-bold text-emerald-800">العميل بيشوف: {savingLabel(quote)}</p>}
            <p className="mt-3 text-xs text-espresso-400">السعر بيتحسب أوتوماتيك من أسعار المنتجات الحالية، فلو غيّرت سعر منتج سعر الباقة بيتعدّل معاه.</p>
            {unavailable.length > 0 && (
              <p className="mt-3 flex gap-1.5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                العرض مش هيتباع طول ما فيه منتج مش متاح: {unavailable.map((p) => p.name).join('، ')}
              </p>
            )}
            <div className="mt-4 border-t border-cream-200 pt-4">
              <Toggle checked={b.is_visible} onChange={set('is_visible')} label="ظاهر في الموقع" />
            </div>
          </Panel>
        </div>
      </div>

      <SaveBar onSave={save} {...st} label={isNew ? 'إنشاء العرض' : 'حفظ'} />
    </div>
  )
}
