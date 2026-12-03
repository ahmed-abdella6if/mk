import { Star } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import CrudPage from './CrudPage'

export default function ReviewsAdmin() {
  const { reload } = useSite()
  return (
    <CrudPage
      table="reviews"
      title="آراء العملاء"
      subtitle="ضيف آراء عملائك الحقيقية علشان تظهر في الرئيسية (القسم بيختفي لو مفيش آراء)"
      toggleKey="is_visible"
      defaults={{ customer_name: '', city: '', rating: 5, body: '', is_visible: true }}
      fields={[
        { key: 'customer_name', label: 'اسم العميل', required: true },
        { key: 'city', label: 'المدينة' },
        { key: 'rating', label: 'التقييم', type: 'select', options: [5, 4, 3, 2, 1].map((n) => ({ value: n, label: '★'.repeat(n) })) },
        { key: 'body', label: 'الرأي', type: 'textarea', required: true },
      ]}
      beforeSave={(row) => ({ ...row, rating: Number(row.rating) || 5 })}
      onChange={reload}
      render={(r) => (
        <div>
          <p className="font-bold">
            {r.customer_name} <span className="text-xs font-normal text-espresso-400">{r.city}</span>
          </p>
          <div className="flex text-gold-500">{Array.from({ length: r.rating }).map((_, i) => <Star key={i} size={13} fill="currentColor" />)}</div>
          <p className="line-clamp-1 text-sm text-espresso-500">{r.body}</p>
        </div>
      )}
    />
  )
}
