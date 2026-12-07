import { useEffect, useState } from 'react'
import { Download, Share, SquarePlus, X } from 'lucide-react'
import { canPromptInstall, isIos, isStandalone, promptInstall, subscribeInstall } from '../lib/pwa'

const DISMISS_KEY = 'bmb-install-dismissed'

function useInstallState() {
  const [, tick] = useState(0)
  useEffect(() => subscribeInstall(() => tick((n) => n + 1)), [])
  return { installed: isStandalone(), canPrompt: canPromptInstall(), ios: isIos() }
}

// Panduan / tombol pasang aplikasi di HP.
// variant "card": kotak besar (halaman /app). variant "banner": strip kecil yang bisa ditutup.
export default function InstallApp({ variant = 'card', dark = false }) {
  const { installed, canPrompt, ios } = useInstallState()
  const [dismissed, setDismissed] = useState(() => {
    try {
      return variant === 'banner' && window.localStorage.getItem(DISMISS_KEY) === '1'
    } catch {
      return false
    }
  })
  if (installed || dismissed) return null
  if (variant === 'banner' && !canPrompt && !ios) return null

  const dismiss = () => {
    setDismissed(true)
    try {
      window.localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      /* abaikan */
    }
  }

  const iosSteps = (
    <ol className="mt-2 space-y-1.5 text-sm">
      <li className="flex items-center gap-2">
        1. Ketuk tombol <Share size={15} className="shrink-0" /> <b>Bagikan</b> di Safari
      </li>
      <li className="flex items-center gap-2">
        2. Pilih <SquarePlus size={15} className="shrink-0" /> <b>Tambah ke Layar Utama</b>
      </li>
      <li>3. Ketuk <b>Tambah</b>, ikon Bangsa Media muncul di HP</li>
    </ol>
  )

  if (variant === 'banner') {
    return (
      <div className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${dark ? 'border-white/10 bg-white/5 text-slate-200' : 'border-sky-100 bg-sky-50 text-slate-700'}`}>
        <img src="/icon-192.png" alt="" className="h-9 w-9 shrink-0 rounded-xl bg-white p-1" />
        <div className="min-w-0 flex-1">
          <p className={`font-semibold ${dark ? 'text-white' : 'text-ink'}`}>Pasang aplikasi Bangsa Media di HP</p>
          {canPrompt ? <p className="text-xs opacity-80">Buka lebih cepat langsung dari layar utama, tanpa browser.</p> : iosSteps}
        </div>
        {canPrompt && (
          <button type="button" onClick={promptInstall} className="shrink-0 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white">
            Pasang
          </button>
        )}
        <button type="button" onClick={dismiss} aria-label="Tutup" className="shrink-0 opacity-60 hover:opacity-100">
          <X size={16} />
        </button>
      </div>
    )
  }

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 text-slate-700">
      <p className="flex items-center gap-2 font-bold text-ink">
        <Download size={18} className="text-sky-600" /> Pasang di HP
      </p>
      {canPrompt ? (
        <>
          <p className="mt-1 text-sm">Pasang aplikasi ini agar bisa dibuka langsung dari layar utama, seperti aplikasi biasa.</p>
          <button type="button" onClick={promptInstall} className="mt-3 w-full rounded-2xl bg-sky-600 py-3 text-sm font-semibold text-white">
            Pasang aplikasi
          </button>
        </>
      ) : ios ? (
        iosSteps
      ) : (
        <p className="mt-1 text-sm">
          Buka halaman ini di <b>Chrome</b> (Android) atau <b>Safari</b> (iPhone), lalu pilih menu <b>Instal aplikasi / Tambah ke Layar Utama</b>.
        </p>
      )}
    </div>
  )
}
