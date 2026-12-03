import { useSite } from '../context/SiteContext'
import CrudPage from './CrudPage'

export default function BannersAdmin() {
  const { reload } = useSite()
  return (
    <CrudPage
      table="banners"
      title="البانرات الإعلانية"
      subtitle="بتظهر في الصفحة الرئيسية"
      folder="banners"
      toggleKey="is_active"
      defaults={{ title: '', subtitle: '', image_url: '', link_url: '', button_text: '', is_active: true }}
      fields={[
        { key: 'title', label: 'العنوان', required: true },
        { key: 'subtitle', label: 'وصف قصير' },
        { key: 'image_url', label: 'صورة البانر', type: 'image' },
        { key: 'button_text', label: 'نص الزرار' },
        { key: 'link_url', label: 'اللينك', dir: 'ltr', hint: 'مثال: /category/coffee أو /product/french-coffee' },
      ]}
      onChange={reload}
      render={(b) => (
        <div className="flex items-center gap-3">
          {b.image_url && <img src={b.image_url} alt="" className="h-14 w-24 rounded-xl object-cover" />}
          <div className="min-w-0">
            <p className="truncate font-bold">{b.title}</p>
            <p className="truncate text-xs text-espresso-400">{b.subtitle}</p>
          </div>
        </div>
      )}
    />
  )
}
