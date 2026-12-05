import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Tag } from 'lucide-react'
import { fetchBundles } from '../lib/bundles'
import BundleCard from '../components/BundleCard'
import { ProductGridSkeleton } from '../components/ProductCard'
import { EmptyState, useSeo } from '../components/ui'
import { useSite } from '../context/SiteContext'

export default function Offers() {
  const { section } = useSite()
  const sec = section('offers')
  const [rows, setRows] = useState(null)
  useSeo('العروض والباقات')

  useEffect(() => {
    fetchBundles().then(setRows).catch(() => setRows([]))
  }, [])

  return (
    <div className="container-x py-8 sm:py-12">
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">{sec?.title || 'العروض والباقات'}</h1>
        {sec?.subtitle && <p className="mt-2 text-espresso-500">{sec.subtitle}</p>}
      </div>
      {!rows ? (
        <ProductGridSkeleton />
      ) : !rows.length ? (
        <EmptyState icon={Tag} title="مفيش عروض دلوقتي" text="تابعنا، عروض جديدة نازلة قريب">
          <Link to="/products" className="btn-gold">تسوّق المنتجات</Link>
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {rows.map((b, i) => <BundleCard key={b.id} bundle={b} index={i} />)}
        </div>
      )}
    </div>
  )
}
