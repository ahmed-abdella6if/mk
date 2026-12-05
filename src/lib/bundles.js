import { supabase } from './supabase'
import { PRODUCT_SELECT } from './api'
import { coverImage, num, unitPrice, weightLabel } from './format'

export const BUNDLE_SELECT = `*, bundle_items(id, weight_grams, quantity, sort_order, product_id, product:products(${PRODUCT_SELECT}))`

export const DISCOUNT_TYPES = [
  { v: 'percent', label: 'نسبة خصم %', hint: 'نسبة من مجموع أسعار المنتجات' },
  { v: 'amount', label: 'مبلغ خصم', hint: 'جنيه بيتخصم من المجموع' },
  { v: 'price', label: 'سعر ثابت للباقة', hint: 'سعر الباقة النهائي' },
]

export const sortedBundleItems = (b) => [...(b?.bundle_items || [])].sort((x, y) => x.sort_order - y.sort_order)

export const isBundleExpired = (b) => !!b?.ends_at && new Date(b.ends_at) < new Date()

/**
 * Price of a bundle from live product prices (same formula as private.bundle_quote on the server,
 * which is what the customer is actually charged).
 */
export function quoteBundle(b) {
  const items = sortedBundleItems(b)
  let original = 0
  let available = items.length > 0 && !!b?.is_visible && !isBundleExpired(b)
  for (const i of items) {
    const p = i.product
    if (!p || !p.is_visible || p.status !== 'available') {
      available = false
      continue
    }
    if (p.product_type === 'weight' && (!i.weight_grams || p.price_per_100g == null)) available = false
    if (p.product_type === 'fixed' && p.fixed_price == null) available = false
    original += unitPrice(p, i.weight_grams) * i.quantity
  }
  original = Math.round(original * 100) / 100
  const v = Number(b?.discount_value || 0)
  let price =
    b?.discount_type === 'percent' ? original * (1 - Math.min(v, 100) / 100) : b?.discount_type === 'amount' ? original - v : v
  price = Math.max(0, Math.round(Math.min(price, original)))
  const saving = Math.max(0, Math.round((original - price) * 100) / 100)
  const percent = original > 0 ? Math.round((saving / original) * 100) : 0
  return { original, price, saving, percent, available }
}

/** Short line describing one bundle item, e.g. "قهوة فرنساوي — 250 جرام × 2" */
export function bundleItemLabel({ name, weight_grams, quantity }) {
  return `${name}${weight_grams ? ` — ${weightLabel(weight_grams)}` : ''}${quantity > 1 ? ` × ${quantity}` : ''}`
}

/** Contents snapshot used in the cart / orders: [{product_id, name, weight_grams, quantity}] */
export const bundleContents = (b) =>
  sortedBundleItems(b)
    .filter((i) => i.product)
    .map((i) => ({
      product_id: i.product_id,
      name: i.product.name,
      weight_grams: i.product.product_type === 'weight' ? i.weight_grams : null,
      quantity: i.quantity,
    }))

/** Image for a bundle: its own picture, else the first product's picture. */
export const bundleImage = (b) => b?.image_url || coverImage(sortedBundleItems(b).find((i) => i.product)?.product) || '/logo.png'

export const bundleImages = (b) =>
  sortedBundleItems(b)
    .filter((i) => i.product)
    .map((i) => coverImage(i.product))
    .filter((u, k, a) => a.indexOf(u) === k)

export const savingLabel = (q) => (q.percent >= 1 ? `وفّر ${q.percent}%` : `وفّر ${num(q.saving)} ج.م`)

export async function fetchBundles({ ids, limit } = {}) {
  let q = supabase
    .from('bundles')
    .select(BUNDLE_SELECT)
    .eq('is_visible', true)
    .or(`ends_at.is.null,ends_at.gt.${new Date().toISOString()}`)
    .order('sort_order')
    .order('created_at')
  if (ids) q = q.in('id', ids)
  if (limit) q = q.limit(limit)
  const { data, error } = await q
  if (error) throw error
  return data
}

export async function fetchBundleBySlug(slug) {
  const { data, error } = await supabase.from('bundles').select(BUNDLE_SELECT).eq('slug', slug).maybeSingle()
  if (error) throw error
  return data
}

export const bundleUrl = (b) => `/offer/${b.slug}`
