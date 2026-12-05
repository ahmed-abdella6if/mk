import { useMemo, useState } from 'react'
import { Check, Clock, ShoppingBag } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { compareAtPrice, defaultWeight, egp, isValidCustomWeight, sortedWeights, unitPrice, weightLabel, weightShort } from '../lib/format'
import { QtyStepper } from './ui'

/** Weight chips + optional custom weight input. */
export function WeightPicker({ product, value, onChange }) {
  const weights = sortedWeights(product)
  const isCustom = value && !weights.includes(Number(value))
  const [customOpen, setCustomOpen] = useState(isCustom)
  const [custom, setCustom] = useState(isCustom ? String(value) : '')
  const customValid = custom !== '' && isValidCustomWeight(product, Number(custom))

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="اختار الوزن">
        {weights.map((g) => {
          const active = Number(value) === g && !customOpen
          return (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                setCustomOpen(false)
                onChange(g)
              }}
              className={`min-w-[5.25rem] rounded-2xl border px-3 py-2.5 text-center transition ${
                active
                  ? 'border-gold-500 bg-gold-500 text-white shadow-soft'
                  : 'border-cream-200 bg-white text-espresso-600 hover:border-gold-300'
              }`}
            >
              <span className="block text-[15px] font-bold">{weightLabel(g)}</span>
              <span className={`block text-xs ${active ? 'text-gold-50' : 'text-espresso-400'}`}>{egp(unitPrice(product, g))}</span>
            </button>
          )
        })}
        {product.allow_custom_weight && (
          <button
            type="button"
            role="radio"
            aria-checked={customOpen}
            onClick={() => setCustomOpen(true)}
            className={`rounded-2xl border border-dashed px-4 py-2.5 text-[15px] font-bold transition ${
              customOpen ? 'border-gold-500 bg-gold-50 text-gold-700' : 'border-gold-300 text-gold-700 hover:bg-gold-50'
            }`}
          >
            وزن تاني؟
          </button>
        )}
      </div>
      {customOpen && (
        <div className="mt-3 animate-fadeUp rounded-2xl bg-gold-50 p-3">
          <label htmlFor={`cw-${product.id}`} className="label">اكتب الوزن اللي تحبه (بالجرام)</label>
          <div className="flex items-center gap-2">
            <input
              id={`cw-${product.id}`}
              type="number"
              inputMode="numeric"
              min={product.min_custom_weight}
              max={product.max_custom_weight}
              step={product.custom_weight_step}
              value={custom}
              onChange={(e) => {
                setCustom(e.target.value)
                const g = Number(e.target.value)
                if (isValidCustomWeight(product, g)) onChange(g)
              }}
              className="input max-w-[10rem]"
              placeholder={`مثلاً ${product.min_custom_weight + product.custom_weight_step * 2}`}
            />
            <span className="font-bold text-espresso-500">جرام</span>
          </div>
          <p className={`mt-2 text-xs ${custom && !customValid ? 'text-rose-600' : 'text-espresso-500'}`}>
            من {weightShort(product.min_custom_weight)} لـ {weightShort(product.max_custom_weight)}، بمضاعفات {product.custom_weight_step} جرام
          </p>
        </div>
      )}
    </div>
  )
}

export function StatusNotice({ status }) {
  if (status === 'coming_soon')
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-gold-200 bg-gradient-to-l from-gold-50 to-cream-100 p-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold-500 text-white"><Clock size={20} /></span>
        <div>
          <p className="font-display text-lg font-bold text-gold-700">قريباً جداً</p>
          <p className="text-sm text-espresso-500">المنتج ده هينزل قريب.. تابعنا علشان تكون أول واحد يجرّبه!</p>
        </div>
      </div>
    )
  if (status === 'out_of_stock')
    return <div className="rounded-2xl bg-rose-50 p-4 font-bold text-rose-700">نفذت الكمية حالياً.. هترجع قريب إن شاء الله</div>
  return null
}

/** Full purchase UI used on the product details page. */
export default function PurchasePanel({ product }) {
  const { add } = useCart()
  const isWeight = product.product_type === 'weight'
  const [grams, setGrams] = useState(() => defaultWeight(product))
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const unit = useMemo(() => unitPrice(product, grams), [product, grams])
  const was = compareAtPrice(product, grams)
  const available = product.status === 'available'

  if (!available) return <StatusNotice status={product.status} />

  return (
    <div className="space-y-6">
      {isWeight && (
        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="font-bold">اختار الوزن</h3>
            <span className="text-sm text-espresso-400">
              {egp(product.price_per_100g)} لكل 100 جرام
              {product.compare_at_price > product.price_per_100g && <span className="ms-1 line-through">{egp(product.compare_at_price)}</span>}
            </span>
          </div>
          <WeightPicker product={product} value={grams} onChange={setGrams} />
        </div>
      )}
      <div>
        <h3 className="mb-3 font-bold">{isWeight ? 'عدد العبوات' : 'الكمية'}</h3>
        <QtyStepper value={qty} onChange={setQty} />
      </div>

      <div className="rounded-3xl bg-cream-100 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-espresso-500">
          <span>
            {isWeight ? `${weightLabel(grams)} × ${qty}` : `${qty} × ${egp(unit)}`}
            {isWeight && qty > 1 && <span className="ms-1 text-xs">(إجمالي {weightLabel(grams * qty)})</span>}
          </span>
          <span className="text-sm">{egp(unit)} للعبوة</span>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <span className="font-bold">الإجمالي</span>
          <span className="flex items-baseline gap-2" aria-live="polite">
            {was && <span className="text-lg text-espresso-400 line-through">{egp(was * qty)}</span>}
            <span className="font-display text-3xl font-bold text-gold-700">{egp(unit * qty)}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            add(product, grams, qty)
            setAdded(true)
            setTimeout(() => setAdded(false), 1600)
          }}
          className="btn-gold mt-4 w-full py-4 text-lg"
        >
          {added ? <><Check size={20} /> اتضاف للسلة</> : <><ShoppingBag size={20} /> أضف للسلة</>}
        </button>
      </div>
    </div>
  )
}
