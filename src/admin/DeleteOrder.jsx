import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { egp } from '../lib/format'
import { Modal } from './kit'

/** Delete-order button + confirmation sheet. Calls onDeleted() after a successful delete. */
export default function DeleteOrderButton({ order, onDeleted, compact, className = '' }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const del = async () => {
    setBusy(true)
    setError('')
    // order_items are removed automatically (on delete cascade)
    const { error: e, count } = await supabase.from('orders').delete({ count: 'exact' }).eq('id', order.id)
    setBusy(false)
    if (e || !count) return setError(e?.message || 'محصلش حذف، اتأكد إنك داخل بحساب المدير')
    setOpen(false)
    onDeleted?.(order)
  }

  // stop clicks (incl. the modal backdrop) from reaching clickable parent rows/cards
  return (
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
        aria-label={`حذف الطلب ${order.order_number}`}
        className={
          compact
            ? `grid h-9 w-9 shrink-0 place-items-center rounded-full text-espresso-400 transition hover:bg-rose-50 hover:text-rose-600 ${className}`
            : `btn border border-rose-200 bg-white px-4 py-2.5 text-rose-600 hover:bg-rose-50 ${className}`
        }
      >
        <Trash2 size={compact ? 17 : 18} />
        {!compact && 'حذف الطلب'}
      </button>

      <Modal open={open} onClose={() => !busy && setOpen(false)} title="حذف الطلب نهائياً؟">
        <div onClick={(e) => e.stopPropagation()}>
          <div className="rounded-2xl bg-rose-50 p-4 text-sm leading-relaxed text-rose-800">
            هتحذف الطلب <b dir="ltr">#{order.order_number}</b> بتاع <b>{order.customer_name}</b> ({egp(order.total)}) بكل منتجاته.
            <br />
            <b>الحذف نهائي ومش هتقدر ترجعه</b>، والطلب هيختفي من الإحصائيات والإيرادات.
          </div>
          <p className="mt-3 text-xs text-espresso-400">لو الطلب اتلغى بس وعايز تحتفظ بيه في السجل، غيّر حالته لـ «ملغي» بدل الحذف.</p>
          {error && <p className="mt-3 text-sm font-bold text-rose-600">{error}</p>}
          <div className="mt-5 flex gap-2">
            <button type="button" onClick={del} disabled={busy} className="btn flex-1 bg-rose-600 text-white hover:bg-rose-700">
              <Trash2 size={18} /> {busy ? 'جاري الحذف...' : 'أيوه، احذف'}
            </button>
            <button type="button" onClick={() => setOpen(false)} disabled={busy} className="btn-ghost">إلغاء</button>
          </div>
        </div>
      </Modal>
    </span>
  )
}
