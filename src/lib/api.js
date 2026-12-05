import { supabase } from './supabase'

export const PRODUCT_SELECT =
  '*, category:categories(id,slug,name), product_images(id,url,alt,sort_order), product_weight_options(id,grams,sort_order)'

export async function fetchProducts({ categoryId, featured, bestSeller, search, ids, limit, excludeId } = {}) {
  let q = supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('is_visible', true)
    .order('sort_order')
    .order('created_at')
  if (categoryId) q = q.eq('category_id', categoryId)
  if (featured) q = q.eq('is_featured', true)
  if (bestSeller) q = q.eq('is_best_seller', true)
  if (ids) q = q.in('id', ids)
  if (excludeId) q = q.neq('id', excludeId)
  if (search) {
    const s = search.replace(/[%,()*]/g, ' ').trim()
    if (s) q = q.or(`name.ilike.*${s}*,short_description.ilike.*${s}*,description.ilike.*${s}*`)
  }
  if (limit) q = q.limit(limit)
  const { data, error } = await q
  if (error) throw error
  return data
}

export async function fetchProductBySlug(slug) {
  const { data, error } = await supabase.from('products').select(PRODUCT_SELECT).eq('slug', slug).maybeSingle()
  if (error) throw error
  return data
}

/** Upload an image to the public media bucket (admins only, enforced by RLS). Returns the public URL. */
export async function uploadImage(file, folder = 'uploads') {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from('media').upload(path, file, {
    cacheControl: '31536000',
    contentType: file.type,
    upsert: false,
  })
  if (error) throw error
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl
}

const ORDER_ERRORS = {
  INVALID_NAME: 'من فضلك اكتب الاسم بالكامل',
  INVALID_PHONE: 'رقم الموبايل مش صحيح',
  INVALID_WHATSAPP: 'رقم الواتساب مش صحيح',
  INVALID_ADDRESS: 'من فضلك كمّل بيانات العنوان',
  TOO_LONG: 'العنوان أو الملاحظات طويلين أوي',
  EMPTY_CART: 'السلة فاضية',
  PRODUCT_NOT_FOUND: 'في منتج في السلة مبقاش متاح، شيله وجرّب تاني',
  PRODUCT_UNAVAILABLE: 'في منتج في السلة مش متاح دلوقتي',
  INVALID_WEIGHT: 'في وزن مختار مش متاح، عدّل السلة وجرّب تاني',
  INVALID_QUANTITY: 'الكمية مش صحيحة',
  BUNDLE_UNAVAILABLE: 'في عرض في السلة مبقاش متاح، شيله وكمّل',
}

export function orderErrorMessage(err) {
  const msg = err?.message || ''
  const key = Object.keys(ORDER_ERRORS).find((k) => msg.includes(k))
  if (key === 'BUNDLE_UNAVAILABLE') {
    const name = msg.split(':')[1]
    return name?.trim() ? `عرض "${name.trim()}" مبقاش متاح، شيله من السلة وكمّل` : ORDER_ERRORS[key]
  }
  if (key === 'PRODUCT_UNAVAILABLE') {
    const name = msg.split(':')[1]
    return name ? `"${name.trim()}" مش متاح دلوقتي، شيله من السلة وكمّل` : ORDER_ERRORS[key]
  }
  return key ? ORDER_ERRORS[key] : 'حصلت مشكلة، جرّب تاني بعد شوية'
}
