import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Download,
  FileSignature,
  FileText,
  FolderKanban,
  Globe,
  LogOut,
  Mail,
  Package,
  QrCode,
  Receipt,
  Send,
  Server,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient'
import { useContent } from '../context/ContentContext'
import MascotIcon from '../components/MascotIcon'
import SignaturePad from '../components/SignaturePad'
import ProjectProgress from '../components/ProjectProgress'
import { INVOICE_ITEMS_SELECT, invoiceLineItems, invoiceOutstanding } from '../lib/invoiceUtils'
import InstallApp from '../components/InstallApp'
import PushToggle from '../components/PushToggle'
import { PALETTE } from '../admin/tabColors'

// Lazy-load jsPDF (lumayan besar) hanya saat tombol unduh benar-benar diklik,
// supaya pengunjung website biasa (yang tidak pernah buka /portal) tidak ikut
// memuatnya di beranda.
const downloadInvoicePdf = (...args) => import('../lib/pdfGenerator').then((m) => m.generateInvoicePdf(...args))
const downloadReceiptPdf = (...args) => import('../lib/pdfGenerator').then((m) => m.generateReceiptPdf(...args))
const downloadContractPdf = (...args) => import('../lib/pdfGenerator').then((m) => m.generateContractPdf(...args))

// Spasi setelah "Rp" dibuat spasi biasa supaya kalau sempit pindah baris di situ, bukan di tengah angka.
const idr = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0).replace(/\s/g, ' ')

// Warna ceria (sama dengan admin) + abu-abu untuk status netral.
const C = { ...PALETTE, slate: { fg: '#64748b', bg: '#eef2f6' } }
const RAINBOW = 'linear-gradient(90deg,#1d6fe0,#7446d8,#d63a7c,#e05a12,#b87300,#0c9467,#0789cc)'

const INVOICE_STATUS = {
  draft: { label: 'Draft', color: 'slate' },
  sent: { label: 'Menunggu Pembayaran', color: 'sky' },
  partial: { label: 'Sebagian Dibayar', color: 'amber' },
  paid: { label: 'Lunas', color: 'emerald' },
  overdue: { label: 'Jatuh Tempo', color: 'rose' },
  cancelled: { label: 'Batal', color: 'slate' },
}
const PROJECT_STATUS = {
  planning: { label: 'Perencanaan', color: 'violet' },
  in_progress: { label: 'Sedang Dikerjakan', color: 'amber' },
  completed: { label: 'Selesai', color: 'emerald' },
  cancelled: { label: 'Batal', color: 'slate' },
}
const ASSET_TYPE = {
  domain: { label: 'Domain', icon: Globe, color: 'sky' },
  server: { label: 'Hosting/Server', icon: Server, color: 'indigo' },
  ssl: { label: 'SSL', icon: ShieldCheck, color: 'emerald' },
  email: { label: 'Email Bisnis', icon: Mail, color: 'pink' },
  subscription: { label: 'Langganan/Lisensi', icon: BadgeCheck, color: 'violet' },
  other: { label: 'Layanan', icon: Package, color: 'orange' },
}
const ASSET_STATUS = {
  active: { label: 'Aktif', color: 'emerald' },
  pending_renewal: { label: 'Menunggu Perpanjangan', color: 'amber' },
  grace_period: { label: 'Masa Tenggang', color: 'orange' },
  expired: { label: 'Kedaluwarsa', color: 'rose' },
  terminated: { label: 'Dihentikan', color: 'slate' },
}
const assetType = (t) => ASSET_TYPE[t] || ASSET_TYPE.other

// ---------- potongan UI kecil ----------
function Chip({ icon: Icon, color = 'sky', size = 36, iconSize = 18, className = '', bg }) {
  const c = C[color] || C.sky
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-xl ${className}`} style={{ width: size, height: size, background: bg ?? c.bg, color: c.fg }}>
      <Icon size={iconSize} />
    </span>
  )
}

function Pill({ color = 'sky', children }) {
  const c = C[color] || C.sky
  return (
    <span className="inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[11px] font-bold leading-tight" style={{ background: c.bg, color: c.fg }}>
      {children}
    </span>
  )
}

function ColorButton({ color = 'sky', icon: Icon, children, onClick, href, small = false }) {
  const c = C[color] || C.sky
  const Tag = href ? 'a' : 'button'
  const linkProps = href ? { href, target: '_blank', rel: 'noopener noreferrer' } : { type: 'button', onClick }
  return (
    <Tag
      {...linkProps}
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold transition hover:brightness-95 active:scale-[0.98] ${small ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-2 text-xs'}`}
      style={{ background: c.bg, color: c.fg }}
    >
      {Icon && <Icon size={small ? 12 : 14} />}
      {children}
    </Tag>
  )
}

function Card({ children, className = '' }) {
  return <div className={`rounded-3xl border border-slate-100 bg-white p-4 shadow-[0_8px_24px_-16px_rgba(15,23,42,0.35)] sm:p-5 ${className}`}>{children}</div>
}

function SectionTitle({ id, icon, color, title, count }) {
  const c = C[color] || C.sky
  return (
    <div id={id} className="mb-3 mt-8 flex scroll-mt-4 items-center gap-2.5">
      <Chip icon={icon} color={color} size={32} iconSize={16} />
      <h2 className="min-w-0 flex-1 text-[15px] font-bold text-ink">{title}</h2>
      {count > 0 && (
        <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: c.bg, color: c.fg }}>
          {count}
        </span>
      )}
    </div>
  )
}

function StatTile({ icon, color, label, value, hint }) {
  const c = C[color] || C.sky
  return (
    <div className="relative overflow-hidden rounded-3xl border p-3.5 sm:p-4" style={{ background: `linear-gradient(140deg, ${c.bg}, #ffffff 85%)`, borderColor: c.bg }}>
      <span className="pointer-events-none absolute -right-5 -top-5 h-16 w-16 rounded-full opacity-60" style={{ background: c.bg }} />
      <Chip icon={icon} color={color} size={30} iconSize={15} bg="rgba(255,255,255,0.75)" className="relative" />
      <p className="relative mt-2 text-[12px] font-medium leading-snug text-slate-500">{label}</p>
      <p
        className="relative mt-0.5 font-bold leading-tight tabular-nums [overflow-wrap:anywhere]"
        style={{ color: c.fg, fontSize: 'clamp(15px, 4.3vw, 19px)' }}
      >
        {value}
      </p>
      {hint && <p className="relative mt-0.5 text-[11px] leading-snug text-slate-500">{hint}</p>}
    </div>
  )
}

function Empty({ icon, color, text }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl border border-dashed border-slate-200 bg-white/70 p-4 text-sm text-slate-500">
      <Chip icon={icon} color={color} size={32} iconSize={16} />
      {text}
    </div>
  )
}

// ---------- login ----------
function LoginForm() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error: err } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/portal` },
    })
    setLoading(false)
    if (err) setError(err.message)
    else setSent(true)
  }

  const shell = 'relative w-full max-w-sm overflow-hidden rounded-3xl bg-white p-7 shadow-[0_24px_60px_-30px_rgba(29,111,224,0.55)] sm:p-8'
  const bar = <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: RAINBOW }} />

  if (sent) {
    return (
      <div className={`${shell} text-center`}>
        {bar}
        <Chip icon={Mail} color="emerald" size={64} iconSize={30} className="mx-auto !rounded-2xl" />
        <h1 className="mt-4 text-lg font-bold text-ink">Cek Email Anda</h1>
        <p className="mt-2 break-words text-sm text-slate-600">
          Kami sudah kirim tautan login ke <strong>{email}</strong>. Klik tautan itu untuk masuk ke Portal Klien.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className={shell}>
      {bar}
      <div className="flex flex-col items-center text-center">
        <MascotIcon variant="assistant" size={64} />
        <h1 className="mt-4 text-xl font-bold text-ink">Portal Klien</h1>
        <p className="mt-1 text-sm text-slate-600">Masuk dengan email untuk melihat status proyek & invoice Anda.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          <Pill color="amber">Proyek</Pill>
          <Pill color="emerald">Invoice</Pill>
          <Pill color="sky">Domain & Hosting</Pill>
          <Pill color="violet">Kontrak</Pill>
        </div>
      </div>
      <div className="mt-6">
        <label className="label-field">Email Terdaftar</label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-field pl-9" placeholder="email@bisnis-anda.com" />
        </div>
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      </div>
      <button type="submit" disabled={loading} className="btn-primary mt-6 w-full disabled:opacity-60">
        <Send size={15} /> {loading ? 'Mengirim...' : 'Kirim Tautan Login'}
      </button>
      <a href="/" className="mt-4 block text-center text-xs text-slate-500 hover:text-gold-deep">
        Kembali ke Beranda
      </a>
    </form>
  )
}

// ---------- kontrak ----------
function SignContractCard({ contract, onSigned }) {
  const [signature, setSignature] = useState(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)

  const submit = async () => {
    if (!signature || !name.trim()) {
      setError('Tanda tangan dan nama lengkap wajib diisi.')
      return
    }
    setBusy(true)
    setError('')
    const { error: err } = await supabase
      .from('acc_contracts')
      .update({ status: 'signed', signature_data: signature, signed_by_name: name.trim(), signed_at: new Date().toISOString() })
      .eq('id', contract.id)
    setBusy(false)
    if (err) setError(err.message)
    else onSigned()
  }

  return (
    <div className="rounded-3xl border p-4" style={{ background: `linear-gradient(140deg, ${C.amber.bg}, #ffffff 90%)`, borderColor: C.amber.bg }}>
      <div className="flex items-center gap-3">
        <Chip icon={FileSignature} color="amber" size={36} iconSize={17} bg="rgba(255,255,255,0.85)" />
        <p className="min-w-0 flex-1 break-words text-sm font-bold text-ink">{contract.title}</p>
      </div>
      <div className="mt-3">
        <ColorButton color="amber" icon={FileSignature} onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Tutup' : 'Baca & Tanda Tangani'}
        </ColorButton>
      </div>
      {expanded && (
        <div className="mt-3 space-y-3">
          <div className="max-h-56 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-600">
            {contract.content.split('\n').map((line, i) => (
              <p key={i} className="mb-2 break-words">
                {line}
              </p>
            ))}
          </div>
          <input
            type="text"
            placeholder="Ketik nama lengkap Anda sebagai konfirmasi"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-field"
          />
          <SignaturePad onChange={setSignature} />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button type="button" disabled={busy} onClick={submit} className="btn-primary w-full !py-2.5 text-xs disabled:opacity-60">
            {busy ? 'Menyimpan...' : 'Setujui & Tanda Tangani Kontrak'}
          </button>
        </div>
      )}
    </div>
  )
}

// ---------- kartu proyek / aset / invoice ----------
function ProjectCard({ project, assets }) {
  const st = PROJECT_STATUS[project.status] || PROJECT_STATUS.planning
  const siteUrl = assets.find((a) => a.website_url)?.website_url
  return (
    <Card>
      <div className="flex items-start gap-3">
        <Chip icon={FolderKanban} color={st.color} size={40} iconSize={19} />
        <div className="min-w-0 flex-1">
          <p className="break-words text-[15px] font-bold leading-snug text-ink">{project.website_name || 'Proyek'}</p>
          <div className="mt-1">
            <Pill color={st.color}>{st.label}</Pill>
          </div>
        </div>
      </div>
      {(siteUrl || assets.some((a) => a.expiry_date)) && (
        <div className="mt-3 space-y-1.5">
          {siteUrl && (
            <div>
              <ColorButton color="teal" icon={Globe} small href={siteUrl}>
                Kunjungi Website
              </ColorButton>
            </div>
          )}
          {assets
            .filter((a) => a.expiry_date)
            .map((a) => {
              const t = assetType(a.asset_type)
              const s = ASSET_STATUS[a.status] || ASSET_STATUS.active
              return (
                <p key={a.id} className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-600">
                  <t.icon size={13} style={{ color: C[t.color].fg }} className="shrink-0" />
                  <span>
                    {t.label} aktif s/d <b className="font-semibold text-ink">{a.expiry_date}</b>
                  </span>
                  <Pill color={s.color}>{s.label}</Pill>
                </p>
              )
            })}
        </div>
      )}
      <ProjectProgress projectId={project.id} />
    </Card>
  )
}

function AssetCard({ asset }) {
  const t = assetType(asset.asset_type)
  const s = ASSET_STATUS[asset.status] || ASSET_STATUS.active
  return (
    <Card className="!p-3.5">
      <div className="flex items-start gap-3">
        <Chip icon={t.icon} color={t.color} size={38} iconSize={18} />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: C[t.color].fg }}>
            {t.label}
          </p>
          <p className="[overflow-wrap:anywhere] text-sm font-bold leading-snug text-ink">{asset.domain_name || '-'}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Calendar size={12} /> s/d {asset.expiry_date || '-'}
            </span>
            <Pill color={s.color}>{s.label}</Pill>
          </div>
        </div>
      </div>
    </Card>
  )
}

function Amount({ label, value, color }) {
  const c = C[color]
  return (
    <div className="min-w-0 rounded-2xl px-3 py-2" style={{ background: c.bg }}>
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className="text-[13px] font-bold tabular-nums [overflow-wrap:anywhere]" style={{ color: c.fg }}>
        {value}
      </p>
    </div>
  )
}

function InvoiceCard({ inv, client, brand }) {
  const st = INVOICE_STATUS[inv.status] || INVOICE_STATUS.sent
  const outstanding = invoiceOutstanding(inv)
  return (
    <Card>
      <div className="flex items-start gap-3">
        <Chip icon={FileText} color={st.color} size={40} iconSize={19} />
        <div className="min-w-0 flex-1">
          <p className="[overflow-wrap:anywhere] text-[15px] font-bold leading-snug text-ink">{inv.invoice_number}</p>
          <div className="mt-1">
            <Pill color={st.color}>{st.label}</Pill>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Amount label="Total" value={idr(inv.total_amount)} color="sky" />
        <Amount label="Terbayar" value={idr(inv.paid_amount)} color="emerald" />
        <div className="col-span-2 sm:col-span-1">
          <Amount label="Sisa" value={idr(outstanding)} color={outstanding > 0 ? 'rose' : 'emerald'} />
        </div>
      </div>

      <div className="mt-3">
        <ColorButton color="blue" icon={Download} onClick={() => downloadInvoicePdf({ ...inv, items: invoiceLineItems(inv) }, client, brand)}>
          Unduh PDF Invoice
        </ColorButton>
      </div>

      {brand?.qrisImageUrl && outstanding > 0 && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl p-3" style={{ background: C.fuchsia.bg }}>
          <img src={brand.qrisImageUrl} alt="QRIS" className="h-20 w-20 shrink-0 rounded-xl border border-white bg-white object-contain p-1" />
          <div className="min-w-0 text-[11px] leading-relaxed text-slate-600">
            <p className="mb-0.5 flex items-center gap-1 text-xs font-bold" style={{ color: C.fuchsia.fg }}>
              <QrCode size={13} /> Bayar pakai QRIS
            </p>
            Scan QRIS ini, lalu masukkan nominal{' '}
            <span className="font-bold tabular-nums" style={{ color: C.fuchsia.fg }}>
              {idr(outstanding)}
            </span>{' '}
            secara manual.
          </div>
        </div>
      )}

      {inv.acc_payments?.length > 0 && (
        <div className="mt-3 border-t border-slate-100 pt-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">Riwayat Pembayaran</p>
          <div className="space-y-2">
            {inv.acc_payments.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-50 p-2.5">
                <Chip icon={CheckCircle2} color="emerald" size={28} iconSize={14} />
                <div className="min-w-0 flex-1 text-[11px] text-slate-600">
                  <p className="font-bold tabular-nums text-emerald-700">{idr(p.amount_paid)}</p>
                  <p className="[overflow-wrap:anywhere]">
                    {p.payment_date} &bull; {p.receipt_number}
                  </p>
                </div>
                <ColorButton color="emerald" icon={Download} small onClick={() => downloadReceiptPdf(p, inv, client, brand)}>
                  Kuitansi
                </ColorButton>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}

// ---------- tampilan portal (tanpa ambil data, supaya mudah diuji) ----------
export function PortalView({ client, projects, invoices, assets, contracts, brand, onLogout, onContractSigned, banners = null }) {
  const pending = contracts.filter((c) => c.status === 'sent')
  const signed = contracts.filter((c) => c.status === 'signed')
  const standaloneAssets = assets.filter((a) => !a.project_id)
  const activeInvoices = invoices.filter((i) => i.status !== 'cancelled' && i.status !== 'draft')
  const outstanding = activeInvoices.reduce((s, i) => s + Math.max(0, invoiceOutstanding(i)), 0)
  const paid = activeInvoices.reduce((s, i) => s + (Number(i.paid_amount) || 0), 0)
  const runningProjects = projects.filter((p) => p.status === 'planning' || p.status === 'in_progress').length
  const liveAssets = assets.filter((a) => a.status !== 'terminated' && a.status !== 'expired').length
  const initial = (client.company_name || '?').trim().charAt(0).toUpperCase()

  const jumps = [
    { id: 'portal-proyek', label: 'Proyek', icon: FolderKanban, color: 'amber' },
    standaloneAssets.length > 0 && { id: 'portal-layanan', label: 'Domain & Server', icon: Globe, color: 'sky' },
    { id: 'portal-invoice', label: 'Invoice', icon: Receipt, color: 'emerald' },
    (pending.length > 0 || signed.length > 0) && { id: pending.length > 0 ? 'portal-kontrak-tunggu' : 'portal-kontrak', label: 'Kontrak', icon: FileSignature, color: 'violet' },
  ].filter(Boolean)

  return (
    <div className="w-full max-w-3xl">
      {/* Kepala */}
      <div className="relative overflow-hidden rounded-3xl p-5 text-white shadow-[0_20px_50px_-28px_rgba(116,70,216,0.8)]" style={{ background: 'linear-gradient(135deg,#1d6fe0 0%,#7446d8 55%,#d63a7c 100%)' }}>
        <span className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/10" />
        <span className="pointer-events-none absolute -bottom-12 right-16 h-28 w-28 rounded-full bg-white/10" />
        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-lg font-extrabold backdrop-blur">{initial}</span>
          <p className="flex min-w-0 flex-1 items-center gap-1 text-xs text-white/85">
            <Sparkles size={12} className="shrink-0" /> Selamat datang,
          </p>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold backdrop-blur transition hover:bg-white/30"
          >
            <LogOut size={13} /> Keluar
          </button>
        </div>
        <h1 className="relative mt-3 text-lg font-bold leading-snug [overflow-wrap:anywhere] sm:text-xl">{client.company_name}</h1>
        <p className="relative mt-1 text-[13px] text-white/85">Semua proyek, layanan, dan tagihan Anda di Bangsa Media Bali, dalam satu tempat.</p>
      </div>

      {/* Ringkasan angka */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={FolderKanban} color="amber" label="Proyek berjalan" value={runningProjects} hint={`${projects.length} proyek total`} />
        <StatTile icon={Wallet} color={outstanding > 0 ? 'rose' : 'emerald'} label="Sisa tagihan" value={idr(outstanding)} hint={outstanding > 0 ? 'Belum dibayar' : 'Semua lunas'} />
        <StatTile icon={CheckCircle2} color="emerald" label="Sudah dibayar" value={idr(paid)} />
        <StatTile icon={Globe} color="sky" label="Layanan aktif" value={liveAssets} hint="Domain, hosting, dll." />
      </div>

      {/* Lompat ke bagian */}
      <div className="-mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {jumps.map((j) => {
          const c = C[j.color]
          return (
            <a
              key={j.id}
              href={`#${j.id}`}
              onClick={(e) => {
                e.preventDefault()
                document.getElementById(j.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold"
              style={{ background: c.bg, color: c.fg }}
            >
              <j.icon size={13} /> {j.label}
            </a>
          )
        })}
      </div>

      {banners && <div className="mt-4 space-y-3 empty:hidden">{banners}</div>}

      {pending.length > 0 && (
        <>
          <SectionTitle id="portal-kontrak-tunggu" icon={FileSignature} color="amber" title="Kontrak Menunggu Tanda Tangan" count={pending.length} />
          <div className="space-y-3">
            {pending.map((c) => (
              <SignContractCard key={c.id} contract={c} onSigned={onContractSigned} />
            ))}
          </div>
        </>
      )}

      <SectionTitle id="portal-proyek" icon={FolderKanban} color="amber" title="Proyek Saya" count={projects.length} />
      <div className="space-y-3">
        {projects.length === 0 && <Empty icon={FolderKanban} color="amber" text="Belum ada proyek tercatat." />}
        {projects.map((p) => (
          <ProjectCard key={p.id} project={p} assets={assets.filter((a) => a.project_id === p.id)} />
        ))}
      </div>

      {standaloneAssets.length > 0 && (
        <>
          <SectionTitle id="portal-layanan" icon={Globe} color="sky" title="Domain & Server Saya" count={standaloneAssets.length} />
          <div className="grid gap-3 sm:grid-cols-2">
            {standaloneAssets.map((a) => (
              <AssetCard key={a.id} asset={a} />
            ))}
          </div>
        </>
      )}

      <SectionTitle id="portal-invoice" icon={Receipt} color="emerald" title="Invoice & Pembayaran" count={invoices.length} />
      <div className="space-y-3">
        {invoices.length === 0 && <Empty icon={Receipt} color="emerald" text="Belum ada invoice." />}
        {invoices.map((inv) => (
          <InvoiceCard key={inv.id} inv={inv} client={client} brand={brand} />
        ))}
      </div>

      {signed.length > 0 && (
        <>
          <SectionTitle id="portal-kontrak" icon={FileSignature} color="violet" title="Kontrak Tersimpan" count={signed.length} />
          <div className="space-y-2">
            {signed.map((c) => (
              <Card key={c.id} className="!p-3.5">
                <div className="flex flex-wrap items-center gap-3">
                  <Chip icon={FileSignature} color="violet" size={34} iconSize={16} />
                  <p className="min-w-0 flex-1 break-words text-sm font-semibold text-ink">{c.title}</p>
                  <ColorButton color="violet" icon={Download} small onClick={() => downloadContractPdf(c, client, brand)}>
                    Unduh PDF
                  </ColorButton>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <p className="mt-10 text-center text-[11px] text-slate-600">Butuh bantuan? Hubungi tim Bangsa Media Bali kapan saja.</p>
    </div>
  )
}

// ---------- ambil data klien ----------
function Dashboard({ session }) {
  const { content } = useContent()
  const [qrisUrl, setQrisUrl] = useState('')
  const brand = { name: content.brand?.name, address: content.contact?.address, phone: content.contact?.phone, email: content.contact?.email, qrisImageUrl: qrisUrl }
  const [client, setClient] = useState(null)
  const [projects, setProjects] = useState([])
  const [invoices, setInvoices] = useState([])
  const [assets, setAssets] = useState([])
  const [contracts, setContracts] = useState([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    supabase.rpc('get_public_qris_url').then(({ data }) => setQrisUrl(data || ''))
  }, [])

  useEffect(() => {
    const load = async () => {
      await supabase.rpc('claim_client_record')
      const { data: clientRow } = await supabase.from('acc_clients').select('*').eq('client_user_id', session.user.id).maybeSingle()
      if (!clientRow) {
        setNotFound(true)
        setLoading(false)
        return
      }
      setClient(clientRow)
      const [proj, inv] = await Promise.all([
        supabase.from('acc_projects').select('*').eq('client_id', clientRow.id).order('created_at', { ascending: false }),
        supabase.from('acc_invoices').select('*, acc_payments(*), ' + INVOICE_ITEMS_SELECT).eq('client_id', clientRow.id).order('created_at', { ascending: false }),
      ])
      setProjects(proj.data || [])
      setInvoices(inv.data || [])
      const { data: assetRows } = await supabase.from('acc_digital_assets').select('*').eq('client_id', clientRow.id).order('expiry_date')
      setAssets(assetRows || [])
      const { data: contractRows } = await supabase.from('acc_contracts').select('*').eq('client_id', clientRow.id).order('created_at', { ascending: false })
      setContracts(contractRows || [])
      setLoading(false)
    }
    load()
  }, [session])

  const reloadContracts = async () => {
    if (!client) return
    const { data } = await supabase.from('acc_contracts').select('*').eq('client_id', client.id).order('created_at', { ascending: false })
    setContracts(data || [])
  }

  const logout = () => supabase.auth.signOut()

  if (loading) {
    return <p className="self-center text-sm text-slate-600">Memuat data Anda...</p>
  }

  if (notFound) {
    return (
      <div className="relative w-full max-w-md self-center overflow-hidden rounded-3xl bg-white p-8 text-center shadow-card">
        <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: RAINBOW }} />
        <Chip icon={AlertTriangle} color="amber" size={64} iconSize={30} className="mx-auto !rounded-2xl" />
        <h1 className="mt-4 text-lg font-bold text-ink">Data Belum Ditemukan</h1>
        <p className="mt-2 break-words text-sm text-slate-600">
          Email <strong>{session.user.email}</strong> belum terdaftar sebagai klien kami. Hubungi tim Bangsa Media Bali jika ini keliru.
        </p>
        <button type="button" onClick={logout} className="btn-secondary mt-6 !px-4 !py-2 text-xs">
          <LogOut size={14} /> Keluar
        </button>
      </div>
    )
  }

  return (
    <PortalView
      client={client}
      projects={projects}
      invoices={invoices}
      assets={assets}
      contracts={contracts}
      brand={brand}
      onLogout={logout}
      onContractSigned={reloadContracts}
      banners={
        <>
          <InstallApp variant="banner" />
          <PushToggle />
        </>
      }
    />
  )
}

export default function PortalPage() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setSession(null)
      return
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => listener.subscription.unsubscribe()
  }, [])

  return (
    <div className="flex min-h-screen flex-col items-center bg-site-gradient px-3 pb-10 pt-[max(1rem,env(safe-area-inset-top))] sm:px-5 sm:py-12">
      <div className={`flex w-full flex-1 justify-center ${session ? '' : 'items-center'}`}>
        {!isSupabaseConfigured ? (
          <p className="text-sm text-slate-600">Portal klien belum tersedia.</p>
        ) : session === undefined ? (
          <p className="text-sm text-slate-600">Memuat...</p>
        ) : session ? (
          <Dashboard session={session} />
        ) : (
          <LoginForm />
        )}
      </div>
    </div>
  )
}
