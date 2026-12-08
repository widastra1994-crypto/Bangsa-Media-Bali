import { Clock, Code2, Headphones, Sparkles } from 'lucide-react'
import { useDisplayContent } from '../context/LanguageContext'
import { color, fun } from '../lib/funColors'

// Warna yang dipilih di CMS -> palet ceria
const CMS_COLOR = { cyan: 'sky', gold: 'amber', blue: 'blue', emerald: 'emerald' }

const ICONS = { 'code-2': Code2, clock: Clock, sparkles: Sparkles, headphones: Headphones }

export default function Advantages() {
  const { content } = useDisplayContent()
  const { advantages } = content

  return (
    <section id="keunggulan" className="relative py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="section-eyebrow">{advantages.eyebrow}</span>
          <h2 className="mt-5 text-3xl font-bold text-ink sm:text-4xl">{advantages.title}</h2>
          <span className="fun-bar" />
          <p className="mt-4 text-slate-600">{advantages.description}</p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {advantages.items.map((item, i) => {
            const Icon = ICONS[item.icon] || Sparkles
            const c = CMS_COLOR[item.color] ? color(CMS_COLOR[item.color]) : fun(i * 2 + 1)
            return (
              <div
                key={item.id}
                className="glass-panel rounded-2xl p-6 text-center transition-transform duration-300 hover:-translate-y-1.5"
                style={{ background: `linear-gradient(160deg, ${c.bg}, #ffffff 70%)`, borderColor: c.bg }}
              >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-lg" style={{ background: c.fg, boxShadow: `0 10px 20px -10px ${c.fg}` }}>
                  <Icon size={22} />
                </div>
                <h4 className="mb-2 text-base font-bold text-ink">{item.title}</h4>
                <p className="text-xs leading-relaxed text-slate-600">{item.description}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
