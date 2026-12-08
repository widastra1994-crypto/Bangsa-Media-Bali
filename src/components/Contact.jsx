import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { useDisplayContent } from '../context/LanguageContext'
import { PALETTE } from '../lib/funColors'

export default function Contact() {
  const { content } = useDisplayContent()
  const { contact } = content
  const mapsEmbedSrc = `https://www.google.com/maps?q=${encodeURIComponent(contact.mapsQuery)}&output=embed`
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.mapsQuery)}`

  return (
    <section id="kontak" className="relative py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="section-eyebrow">{contact.eyebrow}</span>
          <h2 className="mt-5 text-3xl font-bold text-ink sm:text-4xl">{contact.title}</h2>
          <span className="fun-bar" />
          <p className="mt-4 text-slate-600">{contact.description}</p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="glass-panel space-y-5 rounded-2xl p-6 lg:col-span-2">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: PALETTE.pink.bg, color: PALETTE.pink.fg }}>
                <MapPin size={19} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{contact.labels.address}</p>
                <p className="text-sm text-slate-600">{contact.address}</p>
                <a href={mapsLink} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-semibold text-cyan-royal hover:underline">
                  {contact.labels.mapsLink}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: PALETTE.emerald.bg, color: PALETTE.emerald.fg }}>
                <Phone size={19} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{contact.labels.phone}</p>
                <p className="text-sm text-slate-600">{contact.phone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: PALETTE.sky.bg, color: PALETTE.sky.fg }}>
                <Mail size={19} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{contact.labels.email}</p>
                <p className="text-sm text-slate-600 [overflow-wrap:anywhere]">{contact.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: PALETTE.amber.bg, color: PALETTE.amber.fg }}>
                <Clock size={19} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{contact.labels.hours}</p>
                <p className="text-sm text-slate-600">{contact.hours}</p>
              </div>
            </div>
          </div>

          <div className="glass-panel overflow-hidden rounded-2xl lg:col-span-3">
            <iframe
              title="Lokasi Bangsa Media Bali"
              src={mapsEmbedSrc}
              className="h-72 w-full lg:h-full lg:min-h-[320px]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
