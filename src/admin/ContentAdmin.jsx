import { useEffect, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import { Spinner } from '../components/ui'
import { Field, ImageField, PageHeader, Panel, SaveBar, Toggle, useSaver } from './kit'
import { loadSettings, saveSettings } from './settings'

const ICON_OPTIONS = [
  ['leaf', 'ورقة'], ['award', 'جودة'], ['truck', 'توصيل'], ['gift', 'هدية'], ['coffee', 'قهوة'], ['heart', 'قلب'], ['shield', 'أمان'], ['star', 'نجمة'],
]

export default function ContentAdmin() {
  const { reload } = useSite()
  const [s, setS] = useState(null)
  const [st, run] = useSaver()

  useEffect(() => {
    loadSettings().then((x) =>
      setS({
        brand: x.brand || {},
        announcement: x.announcement || {},
        about: x.about || {},
        why: x.why || { items: [] },
        contact: x.contact || {},
        social: x.social || {},
        footer: x.footer || {},
      }),
    )
  }, [])

  if (!s) return <Spinner full />

  const set = (group, key) => (e) => setS((x) => ({ ...x, [group]: { ...x[group], [key]: e?.target ? e.target.value : e } }))
  const whyItems = s.why.items || []
  const setWhy = (items) => setS((x) => ({ ...x, why: { ...x.why, items } }))

  const save = () =>
    run(async () => {
      await saveSettings(s)
      await reload()
    })

  return (
    <div>
      <PageHeader title="محتوى الموقع" subtitle="أي تغيير هنا بيظهر على الموقع على طول بعد الحفظ" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="الهوية">
          <div className="space-y-4">
            <ImageField label="اللوجو" value={s.brand.logo_url} onChange={set('brand', 'logo_url')} folder="brand" />
            <Field label="الشعار (Tagline)"><input className="input" value={s.brand.tagline || ''} onChange={set('brand', 'tagline')} /></Field>
          </div>
        </Panel>

        <Panel title="شريط الإعلان أعلى الموقع">
          <div className="space-y-4">
            <Toggle checked={!!s.announcement.is_visible} onChange={set('announcement', 'is_visible')} label="إظهار الشريط" />
            <Field label="النص"><input className="input" value={s.announcement.text || ''} onChange={set('announcement', 'text')} /></Field>
          </div>
        </Panel>

        <Panel title="بيانات التواصل">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="رقم التليفون"><input className="input" dir="ltr" value={s.contact.phone || ''} onChange={set('contact', 'phone')} /></Field>
            <Field label="رقم الواتساب" hint="بيستخدم في زرار الواتساب العائم"><input className="input" dir="ltr" value={s.contact.whatsapp || ''} onChange={set('contact', 'whatsapp')} /></Field>
            <Field label="العنوان" className="sm:col-span-2"><input className="input" value={s.contact.address || ''} onChange={set('contact', 'address')} /></Field>
            <Field label="مواعيد العمل" className="sm:col-span-2"><input className="input" value={s.contact.hours || ''} onChange={set('contact', 'hours')} /></Field>
          </div>
        </Panel>

        <Panel title="السوشيال ميديا">
          <div className="space-y-4">
            <Field label="لينك فيسبوك"><input className="input" dir="ltr" value={s.social.facebook || ''} onChange={set('social', 'facebook')} /></Field>
            <Field label="لينك إنستجرام" hint="سيبه فاضي علشان الأيقونة متظهرش"><input className="input" dir="ltr" value={s.social.instagram || ''} onChange={set('social', 'instagram')} /></Field>
          </div>
        </Panel>

        <Panel title="عن MK">
          <div className="space-y-4">
            <Field label="العنوان"><input className="input" value={s.about.title || ''} onChange={set('about', 'title')} /></Field>
            <Field label="النص" hint="كل سطر بيظهر كفقرة"><textarea className="input" rows={6} value={s.about.body || ''} onChange={set('about', 'body')} /></Field>
            <ImageField label="الصورة" value={s.about.image_url} onChange={set('about', 'image_url')} folder="about" />
          </div>
        </Panel>

        <Panel
          title="ليه MK؟ (المميزات)"
          actions={
            <button className="inline-flex items-center gap-1 text-sm font-bold text-gold-700" onClick={() => setWhy([...whyItems, { icon: 'star', title: '', text: '' }])}>
              <Plus size={15} /> ميزة
            </button>
          }
        >
          <div className="space-y-3">
            {whyItems.map((it, i) => (
              <div key={i} className="grid grid-cols-[auto_1fr_auto] items-start gap-2 rounded-xl border border-cream-200 p-3">
                <select className="input w-24 px-2 py-2 text-sm" value={it.icon} onChange={(e) => setWhy(whyItems.map((x, k) => (k === i ? { ...x, icon: e.target.value } : x)))}>
                  {ICON_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <div className="space-y-2">
                  <input className="input py-2 text-sm" placeholder="العنوان" value={it.title} onChange={(e) => setWhy(whyItems.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)))} />
                  <input className="input py-2 text-sm" placeholder="الوصف" value={it.text} onChange={(e) => setWhy(whyItems.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)))} />
                </div>
                <button onClick={() => setWhy(whyItems.filter((_, k) => k !== i))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-rose-50 hover:text-rose-600" aria-label="حذف"><X size={16} /></button>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="الفوتر">
          <div className="space-y-4">
            <Field label="نبذة في الفوتر"><textarea className="input" rows={3} value={s.footer.about_text || ''} onChange={set('footer', 'about_text')} /></Field>
            <Field label="حقوق النشر"><input className="input" value={s.footer.copyright || ''} onChange={set('footer', 'copyright')} /></Field>
          </div>
        </Panel>
      </div>
      <SaveBar {...st} onSave={save} />
    </div>
  )
}
