import { Clock, MapPin, Phone } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import { whatsappLink } from '../lib/format'
import { useSeo, WhatsAppIcon } from '../components/ui'
import { SocialLinks } from '../components/StoreLayout'

export default function Contact() {
  const { s } = useSite()
  const c = s('contact')
  const social = s('social')
  useSeo('تواصل معانا', 'كلّم MK على واتساب أو تليفون')
  return (
    <div>
      <section className="bg-espresso py-14 text-center text-white sm:py-20">
        <div className="container-x">
          <h1 className="font-display text-4xl font-bold sm:text-5xl">تواصل معانا</h1>
          <p className="mt-3 text-lg text-cream-200/80">عندك سؤال أو عايز تطلب طلب خاص؟ إحنا موجودين علشانك</p>
        </div>
      </section>
      <section className="container-x -mt-8 grid gap-5 pb-10 sm:grid-cols-2 lg:grid-cols-3">
        {c.whatsapp && (
          <a href={whatsappLink(c.whatsapp, 'أهلا MK، ')} target="_blank" rel="noopener noreferrer" className="card group p-7 text-center transition hover:-translate-y-1 hover:shadow-lift">
            <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-[#25D366] text-white"><WhatsAppIcon size={30} /></span>
            <h2 className="font-display text-xl font-bold">واتساب</h2>
            <p className="mt-1 text-espresso-500" dir="ltr">{c.whatsapp}</p>
            <span className="mt-3 inline-block font-bold text-gold-700">ابعتلنا رسالة ←</span>
          </a>
        )}
        {c.phone && (
          <a href={`tel:${c.phone}`} className="card p-7 text-center transition hover:-translate-y-1 hover:shadow-lift">
            <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-gold-500 text-white"><Phone size={28} /></span>
            <h2 className="font-display text-xl font-bold">اتصل بينا</h2>
            <p className="mt-1 text-espresso-500" dir="ltr">{c.phone}</p>
          </a>
        )}
        {c.address && (
          <div className="card p-7 text-center sm:col-span-2 lg:col-span-1">
            <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-espresso text-gold-300"><MapPin size={28} /></span>
            <h2 className="font-display text-xl font-bold">العنوان</h2>
            <p className="mt-1 text-espresso-500">{c.address}</p>
            {c.hours && <p className="mt-2 flex items-center justify-center gap-1 text-sm text-espresso-400"><Clock size={15} /> {c.hours}</p>}
          </div>
        )}
      </section>
      <section className="container-x pb-6 text-center">
        <h2 className="section-title mb-5">تابعنا على السوشيال ميديا</h2>
        <SocialLinks social={social} contact={{}} className="justify-center" />
      </section>
    </div>
  )
}
