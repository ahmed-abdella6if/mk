const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

export const num = (n) => nf.format(Number(n || 0))
export const egp = (n) => `${nf.format(Number(n || 0))} ج.م`

export function weightLabel(g) {
  if (g == null) return ''
  g = Number(g)
  if (g >= 1000) return `${nf.format(g / 1000)} كيلو`
  return `${g} جرام`
}

export const weightShort = (g) => (Number(g) >= 1000 ? `${nf.format(g / 1000)} ك` : `${g} جم`)

export function unitPrice(product, grams) {
  if (!product) return 0
  if (product.product_type === 'fixed') return Number(product.fixed_price || 0)
  return Math.round(Number(product.price_per_100g || 0) * Number(grams || 0)) / 100
}

/** Price before discount for the same weight, or null when the product isn't discounted. */
export function compareAtPrice(product, grams) {
  const cmp = Number(product?.compare_at_price) || 0
  if (!product || cmp <= 0) return null
  const base = Number(product.product_type === 'fixed' ? product.fixed_price : product.price_per_100g) || 0
  if (cmp <= base) return null
  return product.product_type === 'fixed' ? cmp : Math.round(cmp * Number(grams || 0)) / 100
}

/** Discount percentage (0 when not discounted). */
export function discountPercent(product) {
  const cmp = Number(product?.compare_at_price) || 0
  const base = Number(product?.product_type === 'fixed' ? product?.fixed_price : product?.price_per_100g) || 0
  return cmp > base && base > 0 ? Math.round((1 - base / cmp) * 100) : 0
}

export function sortedWeights(product) {
  return [...(product?.product_weight_options || [])].sort((a, b) => a.grams - b.grams).map((o) => o.grams)
}

export function defaultWeight(product) {
  const w = sortedWeights(product)
  return w[0] || product?.min_custom_weight || 100
}

export function startingPrice(product) {
  if (product.product_type === 'fixed') return Number(product.fixed_price || 0)
  return unitPrice(product, defaultWeight(product))
}

export const sortedImages = (product) =>
  [...(product?.product_images || [])].sort((a, b) => a.sort_order - b.sort_order)

export const coverImage = (product) => sortedImages(product)[0]?.url || '/logo.png'

export function isValidCustomWeight(product, g) {
  g = Number(g)
  if (!Number.isInteger(g) || g <= 0) return false
  if (sortedWeights(product).includes(g)) return true
  if (!product.allow_custom_weight) return false
  return g >= product.min_custom_weight && g <= product.max_custom_weight && g % product.custom_weight_step === 0
}

/** Egyptian phone -> international digits for WhatsApp (e.g. 01012345678 -> 201012345678) */
export function toWhatsAppNumber(raw) {
  let d = String(raw || '').replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (d.startsWith('20') && d.length === 12) return d
  if (d.startsWith('0') && d.length === 11) return '20' + d.slice(1)
  if (d.length === 10 && d.startsWith('1')) return '20' + d
  return d
}

export const isEgyptMobile = (raw) => /^201[0125]\d{8}$/.test(toWhatsAppNumber(raw))

const isMobileDevice = () =>
  typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)

/** Click-to-chat link: WhatsApp app on mobile, WhatsApp Web on desktop. Never sends automatically. */
export function whatsappLink(phone, text = '') {
  const n = toWhatsAppNumber(phone)
  const t = encodeURIComponent(text)
  return isMobileDevice()
    ? `https://wa.me/${n}${text ? `?text=${t}` : ''}`
    : `https://web.whatsapp.com/send?phone=${n}${text ? `&text=${t}` : ''}`
}

export function orderWhatsAppMessage(order, items) {
  const lines = (items || []).flatMap((i) => {
    const w = i.weight_grams ? ` — ${weightLabel(i.weight_grams)}` : ''
    const head = `• ${i.bundle_contents ? 'عرض ' : ''}${i.product_name}${w} × ${i.quantity} = ${num(i.line_total)} جنيه`
    const sub = (i.bundle_contents || []).map(
      (c) => `   - ${c.name}${c.weight_grams ? ` — ${weightLabel(c.weight_grams)}` : ''}${c.quantity > 1 ? ` × ${c.quantity}` : ''}`,
    )
    return [head, ...sub]
  })
  return [
    `أهلا ${order.customer_name}، معاك فريق MK.`,
    '',
    `بنتواصل مع حضرتك بخصوص الأوردر رقم #${order.order_number}.`,
    '',
    'تفاصيل الأوردر:',
    ...lines,
    '',
    `مصاريف الشحن: ${num(order.delivery_fee)} جنيه`,
    `إجمالي الأوردر: ${num(order.total)} جنيه.`,
    '',
    'شكرا لطلبك من MK ❤️',
  ].join('\n')
}

export const ORDER_STATUSES = [
  { value: 'pending', label: 'قيد الانتظار', cls: 'bg-amber-100 text-amber-800' },
  { value: 'confirmed', label: 'تم التأكيد', cls: 'bg-sky-100 text-sky-800' },
  { value: 'preparing', label: 'جاري التجهيز', cls: 'bg-violet-100 text-violet-800' },
  { value: 'out_for_delivery', label: 'خرج للتوصيل', cls: 'bg-indigo-100 text-indigo-800' },
  { value: 'delivered', label: 'تم التوصيل', cls: 'bg-emerald-100 text-emerald-800' },
  { value: 'cancelled', label: 'ملغي', cls: 'bg-rose-100 text-rose-800' },
]
export const statusMeta = (v) => ORDER_STATUSES.find((s) => s.value === v) || ORDER_STATUSES[0]

export const PRODUCT_STATUS = {
  available: { label: 'متاح', cls: 'bg-emerald-100 text-emerald-800' },
  coming_soon: { label: 'قريباً', cls: 'bg-gold-100 text-gold-800' },
  out_of_stock: { label: 'نفذت الكمية', cls: 'bg-rose-100 text-rose-800' },
}

export const PAYMENT_LABELS = { cash_on_delivery: 'الدفع عند الاستلام' }

export const formatDate = (d) =>
  new Date(d).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Cairo' })

export const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
