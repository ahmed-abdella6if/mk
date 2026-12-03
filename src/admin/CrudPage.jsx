import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Spinner } from '../components/ui'
import { Field, ImageField, Modal, PageHeader, Toggle, useSaver } from './kit'

/**
 * Generic list + modal editor for simple tables.
 * fields: [{ key, label, type: 'text'|'textarea'|'number'|'image'|'toggle'|'select', options, required, hint, dir }]
 */
export default function CrudPage({ table, title, subtitle, fields, defaults, render, toggleKey, orderKey = 'sort_order', folder, beforeSave, onChange, canDelete = true }) {
  const [rows, setRows] = useState(null)
  const [edit, setEdit] = useState(null)
  const [st, run] = useSaver()

  const load = () =>
    supabase
      .from(table)
      .select('*')
      .order(orderKey)
      .then(({ data }) => setRows(data || []))

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table])

  const save = () =>
    run(async () => {
      for (const f of fields) if (f.required && !String(edit[f.key] ?? '').trim()) throw new Error(`${f.label} مطلوب`)
      let row = Object.fromEntries(fields.map((f) => [f.key, f.type === 'number' ? Number(edit[f.key] || 0) : edit[f.key] === '' ? null : edit[f.key]]))
      if (beforeSave) row = beforeSave(row, edit)
      const { error } = edit.id
        ? await supabase.from(table).update(row).eq('id', edit.id)
        : await supabase.from(table).insert({ ...row, [orderKey]: (rows.at(-1)?.[orderKey] || 0) + 1 })
      if (error) throw new Error(error.code === '23505' ? 'القيمة دي مستخدمة قبل كده' : error.message)
      setEdit(null)
      await load()
      onChange?.()
    })

  const patch = async (id, values) => {
    setRows((r) => r.map((x) => (x.id === id ? { ...x, ...values } : x)))
    const { error } = await supabase.from(table).update(values).eq('id', id)
    if (error) alert(error.message)
    onChange?.()
  }

  const remove = async (row) => {
    if (!confirm('متأكد إنك عايز تحذف العنصر ده نهائياً؟')) return
    const { error } = await supabase.from(table).delete().eq('id', row.id)
    if (error) return alert(error.message)
    load()
    onChange?.()
  }

  const move = async (i, d) => {
    const list = [...rows]
    const j = i + d
    if (j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    setRows(list)
    await Promise.all(list.map((x, k) => supabase.from(table).update({ [orderKey]: k + 1 }).eq('id', x.id)))
    onChange?.()
  }

  if (!rows) return <Spinner full />

  return (
    <div>
      <PageHeader title={title} subtitle={subtitle}>
        <button className="btn-gold" onClick={() => setEdit({ ...defaults })}><Plus size={18} /> إضافة</button>
      </PageHeader>
      <div className="space-y-3">
        {rows.map((r, i) => (
          <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-cream-200 bg-white p-3 sm:flex-nowrap">
            <div className="flex flex-col">
              <button onClick={() => move(i, -1)} className="grid h-7 w-7 place-items-center rounded hover:bg-cream-100" aria-label="لفوق"><ArrowUp size={15} /></button>
              <button onClick={() => move(i, 1)} className="grid h-7 w-7 place-items-center rounded hover:bg-cream-100" aria-label="لتحت"><ArrowDown size={15} /></button>
            </div>
            <div className="min-w-0 flex-1">{render(r)}</div>
            {toggleKey && <Toggle checked={r[toggleKey]} onChange={(v) => patch(r.id, { [toggleKey]: v })} label="ظاهر" />}
            <button onClick={() => setEdit(r)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-gold-50 hover:text-gold-700" aria-label="تعديل"><Pencil size={17} /></button>
            {canDelete && (
              <button onClick={() => remove(r)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-rose-50 hover:text-rose-600" aria-label="حذف"><Trash2 size={17} /></button>
            )}
          </div>
        ))}
        {!rows.length && <p className="rounded-2xl bg-white py-12 text-center text-espresso-400">لسه مفيش حاجة.. اضغط "إضافة"</p>}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'تعديل' : 'إضافة جديدة'}>
        {edit && (
          <div className="space-y-4">
            {fields.map((f) => {
              const v = edit[f.key] ?? ''
              const on = (val) => setEdit((x) => ({ ...x, [f.key]: val }))
              if (f.type === 'image') return <ImageField key={f.key} label={f.label} value={v} onChange={on} folder={folder} />
              if (f.type === 'toggle') return <Toggle key={f.key} checked={!!v} onChange={on} label={f.label} />
              return (
                <Field key={f.key} label={`${f.label}${f.required ? ' *' : ''}`} hint={f.hint}>
                  {f.type === 'textarea' ? (
                    <textarea className="input" rows={4} value={v} onChange={(e) => on(e.target.value)} />
                  ) : f.type === 'select' ? (
                    <select className="input" value={v} onChange={(e) => on(e.target.value)}>
                      {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  ) : (
                    <input className="input" type={f.type === 'number' ? 'number' : 'text'} dir={f.dir} value={v} onChange={(e) => on(e.target.value)} />
                  )}
                </Field>
              )
            })}
            {st.error && <p className="text-sm font-bold text-rose-600">{st.error}</p>}
            <div className="flex gap-2 pt-2">
              <button className="btn-gold flex-1" onClick={save} disabled={st.saving}>{st.saving ? 'جاري الحفظ...' : 'حفظ'}</button>
              <button className="btn-ghost" onClick={() => setEdit(null)}>إلغاء</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
