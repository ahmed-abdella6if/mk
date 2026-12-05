import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ExternalLink } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useSite } from '../context/SiteContext'
import { Spinner } from '../components/ui'
import { Field, GalleryField, PageHeader, Panel, SaveBar, Toggle, useSaver } from './kit'
import { loadSettings, saveSettings } from './settings'

const SECTION_NAMES = {
  hero: 'الواجهة الرئيسية (Hero)',
  categories: 'الأقسام',
  featured: 'منتجات مختارة',
  banners: 'البانرات الإعلانية',
  offers: 'العروض والباقات',
  best_sellers: 'الأكثر مبيعاً',
  gift_boxes: 'بوكسات الهدايا',
  about: 'عن MK',
  why: 'ليه MK',
  reviews: 'آراء العملاء',
  social: 'السوشيال ميديا',
}

export default function HomepageAdmin() {
  const { reload } = useSite()
  const [sections, setSections] = useState(null)
  const [hero, setHero] = useState(null)
  const [st, run] = useSaver()

  useEffect(() => {
    supabase.from('homepage_sections').select('*').order('sort_order').then(({ data }) => setSections(data || []))
    loadSettings().then((s) => {
      const hv = s.hero || {}
      // older settings had a single image_url
      const images = hv.images?.length ? hv.images : hv.image_url ? [{ url: hv.image_url }] : []
      setHero({ ...hv, images })
    })
  }, [])

  if (!sections || !hero) return <Spinner full />

  const setSec = (key, values) => setSections((list) => list.map((x) => (x.key === key ? { ...x, ...values } : x)))
  const move = (i, d) => {
    const n = [...sections]
    const j = i + d
    if (j < 0 || j >= n.length) return
    ;[n[i], n[j]] = [n[j], n[i]]
    setSections(n)
  }
  const h = (k) => (e) => setHero((x) => ({ ...x, [k]: e?.target ? e.target.value : e }))

  const save = () =>
    run(async () => {
      await saveSettings({ hero: { ...hero, image_url: hero.images[0]?.url || '' } })
      const { error } = await supabase
        .from('homepage_sections')
        .upsert(sections.map((x, i) => ({ key: x.key, title: x.title || null, subtitle: x.subtitle || null, is_visible: x.is_visible, sort_order: i + 1 })))
      if (error) throw error
      await reload()
    })

  return (
    <div>
      <PageHeader title="الصفحة الرئيسية" subtitle="تحكم في كل أقسام الصفحة الرئيسية وترتيبها">
        <a href="/" target="_blank" rel="noopener noreferrer" className="btn-outline px-4 py-2.5"><ExternalLink size={17} /> معاينة</a>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="الواجهة الرئيسية (Hero)">
          <div className="space-y-4">
            <Field label="سطر صغير فوق العنوان"><input className="input" value={hero.eyebrow || ''} onChange={h('eyebrow')} /></Field>
            <Field label="العنوان الرئيسي"><input className="input" value={hero.title || ''} onChange={h('title')} /></Field>
            <Field label="الوصف"><textarea className="input" rows={3} value={hero.subtitle || ''} onChange={h('subtitle')} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="نص الزرار الأساسي"><input className="input" value={hero.cta_text || ''} onChange={h('cta_text')} /></Field>
              <Field label="لينك الزرار"><input className="input" dir="ltr" value={hero.cta_link || ''} onChange={h('cta_link')} /></Field>
              <Field label="نص الزرار التاني"><input className="input" value={hero.secondary_cta_text || ''} onChange={h('secondary_cta_text')} /></Field>
              <Field label="لينك الزرار التاني"><input className="input" dir="ltr" value={hero.secondary_cta_link || ''} onChange={h('secondary_cta_link')} /></Field>
            </div>
            <Field label="صور الواجهة" hint="الصور بتتقلب لوحدها. الأولى هي اللي بتظهر الأول — رتّبها بالأسهم أو امسح أي صورة بالـ ✕. الأفضل صور مربعة.">
              <GalleryField value={hero.images} onChange={h('images')} folder="hero" />
            </Field>
          </div>
        </Panel>

        <Panel title="أقسام الصفحة (الظهور والترتيب والعناوين)">
          <ul className="space-y-3">
            {sections.map((x, i) => (
              <li key={x.key} className={`rounded-xl border p-3 ${x.is_visible ? 'border-cream-200' : 'border-dashed border-cream-200 opacity-60'}`}>
                <div className="flex items-center gap-2">
                  <div className="flex">
                    <button onClick={() => move(i, -1)} className="grid h-8 w-8 place-items-center rounded hover:bg-cream-100" aria-label="لفوق"><ArrowUp size={15} /></button>
                    <button onClick={() => move(i, 1)} className="grid h-8 w-8 place-items-center rounded hover:bg-cream-100" aria-label="لتحت"><ArrowDown size={15} /></button>
                  </div>
                  <span className="flex-1 font-bold">{SECTION_NAMES[x.key] || x.key}</span>
                  <Toggle checked={x.is_visible} onChange={(v) => setSec(x.key, { is_visible: v })} label="ظاهر" />
                </div>
                {!['hero', 'banners', 'about'].includes(x.key) && (
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <input className="input py-2 text-sm" placeholder="العنوان" value={x.title || ''} onChange={(e) => setSec(x.key, { title: e.target.value })} />
                    <input className="input py-2 text-sm" placeholder="وصف قصير" value={x.subtitle || ''} onChange={(e) => setSec(x.key, { subtitle: e.target.value })} />
                  </div>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-espresso-400">المنتجات المختارة والأكثر مبيعاً بتتحدد من صفحة المنتجات، والعروض من صفحة «العروض والباقات».</p>
        </Panel>
      </div>
      <SaveBar {...st} onSave={save} />
    </div>
  )
}
