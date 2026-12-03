import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState, useSeo } from '../components/ui'

export default function NotFound() {
  useSeo('الصفحة مش موجودة')
  return (
    <div className="container-x py-16">
      <EmptyState icon={Compass} title="الصفحة دي مش موجودة" text="يمكن اللينك اتغيّر أو المنتج اتشال">
        <Link to="/" className="btn-gold">ارجع للرئيسية</Link>
      </EmptyState>
    </div>
  )
}
