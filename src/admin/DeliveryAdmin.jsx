import { useState } from 'react'
import { useSite } from '../context/SiteContext'
import { supabase } from '../lib/supabase'
import { egp } from '../lib/format'
import CrudPage from './CrudPage'
import { Field, Panel, useSaver } from './kit'

function DefaultFee() {
  const { s, reload } = useSite()
  const d = s('delivery')
  const [fee, setFee] = useState(d.default_fee ?? 0)
  const [note, setNote] = useState(d.note || '')
  const [st, run] = useSaver()
  return (
    <Panel title="إعدادات عامة للشحن" className="mb-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="سعر الشحن الافتراضي (ج.م)" hint="بيتطبق لو المحافظة مش موجودة في القائمة">
          <input className="input" type="number" min="0" value={fee} onChange={(e) => setFee(e.target.value)} />
        </Field>
        <Field label="ملاحظة الدفع والتوصيل" className="sm:col-span-2" hint="بتظهر في صفحة إتمام الطلب">
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
      <div className="mt-3 flex items-center justify-end gap-3">
        {st.saved && <span className="text-sm font-bold text-emerald-600">اتحفظ ✓</span>}
        {st.error && <span className="text-sm text-rose-600">{st.error}</span>}
        <button
          className="btn-gold px-6 py-2.5"
          disabled={st.saving}
          onClick={() =>
            run(async () => {
              const { error } = await supabase.from('site_settings').upsert({ key: 'delivery', value: { ...d, default_fee: Number(fee) || 0, note } })
              if (error) throw error
              reload()
            })
          }
        >
          حفظ
        </button>
      </div>
    </Panel>
  )
}

export default function DeliveryAdmin() {
  const { reload } = useSite()
  return (
    <div>
      <DefaultFee />
      <CrudPage
        table="delivery_zones"
        title="أسعار الشحن حسب المحافظة"
        subtitle="المحافظات الظاهرة بس هي اللي العميل يقدر يختارها"
        toggleKey="is_active"
        defaults={{ governorate: '', fee: 0, is_active: true }}
        fields={[
          { key: 'governorate', label: 'المحافظة', required: true },
          { key: 'fee', label: 'سعر الشحن (ج.م)', type: 'number' },
        ]}
        onChange={reload}
        render={(z) => (
          <div className="flex items-center justify-between gap-3">
            <span className="font-bold">{z.governorate}</span>
            <span className="font-display font-bold text-gold-700">{egp(z.fee)}</span>
          </div>
        )}
      />
    </div>
  )
}
