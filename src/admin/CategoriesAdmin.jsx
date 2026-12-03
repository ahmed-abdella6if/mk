import { useSite } from '../context/SiteContext'
import { slugify } from '../lib/format'
import CrudPage from './CrudPage'

export default function CategoriesAdmin() {
  const { reload } = useSite()
  return (
    <CrudPage
      table="categories"
      title="الأقسام"
      subtitle="رتّب الأقسام وغيّر صورها وأسماءها"
      folder="categories"
      toggleKey="is_visible"
      defaults={{ name: '', slug: '', description: '', image_url: '', is_visible: true }}
      fields={[
        { key: 'name', label: 'اسم القسم', required: true },
        { key: 'slug', label: 'الرابط (slug)', dir: 'ltr', hint: 'بيظهر في اللينك: /category/coffee — سيبه فاضي يتعمل تلقائي' },
        { key: 'description', label: 'الوصف', type: 'textarea' },
        { key: 'image_url', label: 'صورة القسم', type: 'image' },
      ]}
      beforeSave={(row) => ({ ...row, slug: row.slug || slugify(row.name) })}
      onChange={reload}
      render={(c) => (
        <div className="flex items-center gap-3">
          {c.image_url && <img src={c.image_url} alt="" className="h-14 w-14 rounded-xl object-cover" />}
          <div>
            <p className="font-display text-lg font-bold">{c.name}</p>
            <p className="text-xs text-espresso-400" dir="ltr">/category/{c.slug}</p>
          </div>
        </div>
      )}
    />
  )
}
