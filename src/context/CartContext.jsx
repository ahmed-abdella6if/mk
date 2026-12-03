import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { coverImage, unitPrice } from '../lib/format'

const CartContext = createContext(null)
const KEY = 'mk_cart_v1'

const itemKey = (productId, grams) => `${productId}:${grams || 'fixed'}`

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items))
    } catch {
      /* ignore */
    }
  }, [items])

  // keep tabs in sync
  useEffect(() => {
    const onStorage = (e) => e.key === KEY && setItems(load())
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const add = useCallback((product, grams, qty = 1) => {
    const g = product.product_type === 'weight' ? Number(grams) : null
    const key = itemKey(product.id, g)
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key)
      if (existing) return prev.map((i) => (i.key === key ? { ...i, qty: Math.min(99, i.qty + qty) } : i))
      return [
        ...prev,
        {
          key,
          product_id: product.id,
          slug: product.slug,
          name: product.name,
          image: coverImage(product),
          type: product.product_type,
          grams: g,
          price_per_100g: product.price_per_100g,
          unit_price: unitPrice(product, g),
          weights: (product.product_weight_options || []).map((o) => o.grams).sort((a, b) => a - b),
          allow_custom_weight: product.allow_custom_weight,
          min_custom_weight: product.min_custom_weight,
          max_custom_weight: product.max_custom_weight,
          custom_weight_step: product.custom_weight_step,
          qty,
        },
      ]
    })
    setToast({ name: product.name, image: coverImage(product), id: Date.now() })
  }, [])

  const remove = useCallback((key) => setItems((p) => p.filter((i) => i.key !== key)), [])

  const setQty = useCallback(
    (key, qty) => setItems((p) => p.map((i) => (i.key === key ? { ...i, qty: Math.max(1, Math.min(99, qty)) } : i))),
    [],
  )

  const changeWeight = useCallback((key, grams) => {
    setItems((prev) => {
      const item = prev.find((i) => i.key === key)
      if (!item) return prev
      const newKey = itemKey(item.product_id, grams)
      const updated = {
        ...item,
        key: newKey,
        grams,
        unit_price: Math.round(Number(item.price_per_100g) * grams) / 100,
      }
      const clash = prev.find((i) => i.key === newKey && i.key !== key)
      if (clash) {
        return prev
          .filter((i) => i.key !== key)
          .map((i) => (i.key === newKey ? { ...i, qty: Math.min(99, i.qty + item.qty) } : i))
      }
      return prev.map((i) => (i.key === key ? updated : i))
    })
  }, [])

  /** Refresh names/prices/availability from the live catalog. */
  const sync = useCallback((products) => {
    const byId = Object.fromEntries(products.map((p) => [p.id, p]))
    setItems((prev) =>
      prev.map((i) => {
        const p = byId[i.product_id]
        if (!p) return { ...i, unavailable: true }
        return {
          ...i,
          name: p.name,
          slug: p.slug,
          image: coverImage(p),
          price_per_100g: p.price_per_100g,
          unit_price: unitPrice(p, i.grams),
          weights: (p.product_weight_options || []).map((o) => o.grams).sort((a, b) => a - b),
          allow_custom_weight: p.allow_custom_weight,
          min_custom_weight: p.min_custom_weight,
          max_custom_weight: p.max_custom_weight,
          custom_weight_step: p.custom_weight_step,
          unavailable: p.status !== 'available',
        }
      }),
    )
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo(() => {
    const count = items.reduce((s, i) => s + i.qty, 0)
    const subtotal = items.filter((i) => !i.unavailable).reduce((s, i) => s + i.unit_price * i.qty, 0)
    return { items, count, subtotal, add, remove, setQty, changeWeight, sync, clear, toast, setToast }
  }, [items, add, remove, setQty, changeWeight, sync, clear, toast])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => useContext(CartContext)
