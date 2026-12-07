import { useCallback, useEffect, useState } from 'react'
import { BellOff, BellRing, Loader2, Send, X } from 'lucide-react'
import { disablePush, enablePush, pushStatus, sendTestPush } from '../lib/push'

const DISMISS_KEY = 'bmb-push-dismissed'

// Tombol aktifkan notifikasi HP.
// variant "panel"  : baris ringkas (di dropdown lonceng admin).
// variant "banner" : ajakan yang bisa ditutup, hanya muncul bila belum aktif.
// variant "card"   : kartu lengkap (portal klien).
export default function PushToggle({ variant = 'card' }) {
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [dismissed, setDismissed] = useState(() => {
    try {
      return variant === 'banner' && window.localStorage.getItem(DISMISS_KEY) === '1'
    } catch {
      return false
    }
  })

  const refresh = useCallback(() => {
    pushStatus()
      .then(setStatus)
      .catch(() => setStatus('unsupported'))
  }, [])
  useEffect(refresh, [refresh])

  const run = async (fn, okMsg) => {
    setBusy(true)
    setMsg('')
    try {
      await fn()
      setMsg(okMsg)
    } catch (e) {
      setMsg(e.message || 'Terjadi kesalahan.')
    } finally {
      setBusy(false)
      refresh()
    }
  }
  const enable = () => run(enablePush, 'Notifikasi aktif di perangkat ini.')
  const disable = () => run(disablePush, 'Notifikasi dimatikan di perangkat ini.')
  const test = () => run(sendTestPush, 'Notifikasi tes dikirim, tunggu beberapa detik.')

  if (!status || status === 'unsupported') return null

  if (variant === 'banner') {
    if (dismissed || status !== 'off') return null
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-slate-700">
        <BellRing size={20} className="shrink-0 text-sky-600" />
        <p className="min-w-0 flex-1">
          <b className="text-ink">Aktifkan notifikasi HP</b>
          <span className="block text-xs opacity-80">{msg || 'Dapat kabar pembayaran, lead baru, penawaran & perpanjangan langsung di HP.'}</span>
        </p>
        <button type="button" onClick={enable} disabled={busy} className="shrink-0 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">
          {busy ? <Loader2 size={14} className="animate-spin" /> : 'Aktifkan'}
        </button>
        <button
          type="button"
          aria-label="Tutup"
          className="shrink-0 opacity-60 hover:opacity-100"
          onClick={() => {
            setDismissed(true)
            try {
              window.localStorage.setItem(DISMISS_KEY, '1')
            } catch {
              /* abaikan */
            }
          }}
        >
          <X size={16} />
        </button>
      </div>
    )
  }

  const body = (() => {
    if (status === 'needs-install')
      return <p className="text-xs opacity-80">Di iPhone, pasang aplikasi ke Layar Utama dulu (Bagikan → Tambah ke Layar Utama), lalu buka dari ikonnya untuk mengaktifkan notifikasi.</p>
    if (status === 'denied')
      return <p className="text-xs opacity-80">Notifikasi diblokir. Buka pengaturan browser/HP → Notifikasi → izinkan untuk Bangsa Media, lalu muat ulang.</p>
    if (status === 'on')
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-emerald-600">Aktif di perangkat ini</span>
          <button type="button" onClick={test} disabled={busy} className="flex items-center gap-1 rounded-lg border border-current/20 px-2 py-1 text-[11px] font-semibold opacity-80 hover:opacity-100">
            <Send size={11} /> Kirim tes
          </button>
          <button type="button" onClick={disable} disabled={busy} className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] opacity-60 hover:opacity-100">
            <BellOff size={11} /> Matikan
          </button>
        </div>
      )
    return (
      <button type="button" onClick={enable} disabled={busy} className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">
        {busy ? <Loader2 size={13} className="animate-spin" /> : <BellRing size={13} />} Aktifkan notifikasi HP
      </button>
    )
  })()

  if (variant === 'panel') {
    return (
      <div className="mt-2 border-t border-white/10 px-2 pt-3 text-slate-300">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Notifikasi HP</p>
        {body}
        {msg && <p className="mt-1.5 text-[11px] text-slate-400">{msg}</p>}
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-sky-100 bg-white/80 p-4 text-slate-700 shadow-card">
      <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-ink">
        <BellRing size={16} className="text-sky-600" /> Notifikasi di HP
      </p>
      <p className="mb-2.5 text-xs text-slate-500">Dapat kabar invoice baru, pembayaran diterima, penawaran, dan kontrak langsung di HP Anda.</p>
      {body}
      {msg && <p className="mt-2 text-xs text-slate-500">{msg}</p>}
    </div>
  )
}
