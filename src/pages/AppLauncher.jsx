import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, LayoutDashboard, Loader2, UserRound } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient'
import InstallApp from '../components/InstallApp'
import logoFull from '../assets/logo-full.png'

// Halaman pembuka aplikasi (start_url PWA). Kalau sudah login, langsung
// diarahkan: anggota tim -> /admin, klien -> /portal. Kalau belum, pilih masuk.
export default function AppLauncher() {
  const navigate = useNavigate()
  const [checking, setChecking] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    ;(async () => {
      const { data } = await supabase.auth.getSession()
      const user = data?.session?.user
      if (!user) {
        if (active) setChecking(false)
        return
      }
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
      if (!active) return
      navigate(['owner', 'admin', 'staff', 'viewer'].includes(profile?.role) ? '/admin' : '/portal', { replace: true })
    })()
    return () => {
      active = false
    }
  }, [navigate])

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-sky-600" size={28} />
      </div>
    )
  }

  const choice = (to, Icon, title, desc, fg, bg) => (
    <button
      type="button"
      onClick={() => navigate(to)}
      className="flex w-full items-center gap-4 rounded-3xl border bg-white p-5 text-left shadow-[0_10px_30px_-20px_rgba(15,23,42,0.45)] transition active:scale-[0.99]"
      style={{ borderColor: bg, background: `linear-gradient(135deg, ${bg}, #ffffff 70%)` }}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white" style={{ background: fg, boxShadow: `0 8px 18px -10px ${fg}` }}>
        <Icon size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-ink">{title}</span>
        <span className="block text-sm text-slate-500">{desc}</span>
      </span>
      <ChevronRight size={18} style={{ color: fg }} />
    </button>
  )

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-violet-50/40 to-white px-4 pb-10 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className="mx-auto max-w-md space-y-4">
        <img src={logoFull} alt="Bangsa Media Bali" className="mx-auto h-12 w-auto" />
        <div className="pb-2 pt-4 text-center">
          <span className="mx-auto mb-3 block h-1.5 w-20 rounded-full" style={{ background: 'linear-gradient(90deg,#1d6fe0,#7446d8,#d63a7c,#e05a12,#0c9467)' }} />
          <h1 className="text-2xl font-extrabold text-ink">Selamat datang</h1>
          <p className="mt-1 text-sm text-slate-500">Pilih cara masuk ke aplikasi Bangsa Media Bali.</p>
        </div>
        {choice('/portal', UserRound, 'Saya klien', 'Lihat invoice, penawaran, dan aset digital Anda', '#7446d8', '#eee6ff')}
        {choice('/admin', LayoutDashboard, 'Saya tim Bangsa Media', 'Admin, akunting, proyek, dan laporan', '#0c9467', '#d9f6ea')}
        <div className="pt-4">
          <InstallApp />
        </div>
      </div>
    </div>
  )
}
