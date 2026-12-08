import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { useDisplayContent, useLanguage } from '../context/LanguageContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import FloatingAssistant from '../components/FloatingAssistant'
import PricingCard from '../components/PricingCard'
import PricingComparisonTable from '../components/PricingComparisonTable'
import PricingCalculatorModal from '../components/PricingCalculatorModal'
import { fun } from '../lib/funColors'

export default function PricingPage() {
  const { slug } = useParams()
  const { content } = useDisplayContent()
  const { lang } = useLanguage()
  const t = (id, en) => (lang === 'en' ? en : id)
  const { pricing } = content
  const category = pricing.categories.find((c) => c.slug === slug)
  const [selectedTier, setSelectedTier] = useState(null)

  if (!category) {
    return (
      <div className="min-h-screen bg-site-gradient text-slate-700">
        <Navbar />
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-center">
          <p className="text-2xl font-bold text-ink">{t('Paket tidak ditemukan', 'Package not found')}</p>
          <Link to="/paket" className="btn-primary">
            <ArrowLeft size={16} /> {t('Kembali ke Semua Paket', 'Back to All Plans')}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-site-gradient text-slate-700">
      <Navbar />
      <main className="pb-20 pt-32 lg:pb-28 lg:pt-40">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <Link to="/paket" className="mb-6 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-violet-700 shadow-sm ring-1 ring-violet-100 transition hover:-translate-x-0.5">
            <ArrowLeft size={16} /> {t('Kembali ke Semua Paket', 'Back to All Plans')}
          </Link>

          <div className="mx-auto max-w-2xl text-center">
            <span className="section-eyebrow">{pricing.eyebrow}</span>
            <h1 className="mt-5 text-3xl font-bold text-ink sm:text-4xl">{t(`Paket ${category.label}`, `${category.label} Plan`)}</h1>
            <span className="fun-bar" />
            <p className="mt-4 text-slate-600">{pricing.description}</p>
          </div>

          {pricing.trustBadges?.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-600">
              {pricing.trustBadges.map((badge, i) => (
                <span key={badge} className="flex items-center gap-1.5 rounded-2xl px-3 py-1 text-left font-semibold leading-snug" style={{ background: fun(i + 4).bg, color: fun(i + 4).text }}>
                  <ShieldCheck size={14} className="shrink-0" /> {badge}
                </span>
              ))}
            </div>
          )}

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {pricing.categories.map((cat, i) => (
              <Link
                key={cat.id}
                to={`/paket/${cat.slug}`}
                className="rounded-full border px-5 py-2 text-sm font-semibold transition-all hover:-translate-y-0.5"
                style={
                  cat.slug === category.slug
                    ? { background: fun(i).solid, borderColor: fun(i).solid, color: '#fff', boxShadow: `0 10px 22px -12px ${fun(i).solid}` }
                    : { background: fun(i).bg, borderColor: 'transparent', color: fun(i).text }
                }
              >
                {cat.label}
              </Link>
            ))}
          </div>

          {category.includedBadges?.length > 0 && (
            <p className="mt-6 text-center text-xs text-slate-600">
              {category.intro} <span className="text-slate-800">{category.includedBadges.join(' • ')}</span>
            </p>
          )}

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {category.tiers.map((tier, i) => (
              <PricingCard key={tier.id} tier={tier} index={i} onSelect={setSelectedTier} />
            ))}
          </div>

          <div className="mt-16">
            <h2 className="text-center text-2xl font-bold text-ink">{t(`Bandingkan Paket ${category.label}`, `Compare ${category.label} Plans`)}</h2>
            <span className="fun-bar mb-6" />
            <PricingComparisonTable category={category} />
          </div>
        </div>
      </main>
      <Footer />
      <FloatingAssistant />

      {selectedTier && (
        <PricingCalculatorModal key={selectedTier.id} tier={selectedTier} category={category} onClose={() => setSelectedTier(null)} />
      )}
    </div>
  )
}
