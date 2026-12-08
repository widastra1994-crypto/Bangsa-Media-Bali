import { ChevronLeft, ChevronRight, Download, Printer } from 'lucide-react'
import { monthLabel, shiftMonth } from './ledgerUtils'
import { PALETTE, chipVars } from '../tabColors'

export function PageHeader({ title, description, onExport, exportDisabled, printable, children }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
      <div>
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-400">{description}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {printable && (
          <button type="button" onClick={() => window.print()} className="btn-secondary !px-3 !py-2 text-xs">
            <Printer size={14} /> Cetak / PDF
          </button>
        )}
        {onExport && (
          <button type="button" onClick={onExport} disabled={exportDisabled} className="btn-secondary !px-3 !py-2 text-xs disabled:opacity-50">
            <Download size={14} /> Ekspor CSV
          </button>
        )}
      </div>
    </div>
  )
}

export function MonthPicker({ value, onChange }) {
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={() => onChange(shiftMonth(value, -1))} className="btn-secondary !px-2 !py-2" aria-label="Bulan sebelumnya">
        <ChevronLeft size={14} />
      </button>
      <input type="month" value={value} onChange={(e) => e.target.value && onChange(e.target.value)} className="input-field !w-40" aria-label="Pilih bulan" />
      <button type="button" onClick={() => onChange(shiftMonth(value, 1))} className="btn-secondary !px-2 !py-2" aria-label="Bulan berikutnya">
        <ChevronRight size={14} />
      </button>
    </div>
  )
}

const TONE_COLOR = { default: 'sky', good: 'emerald', bad: 'rose', warn: 'amber', info: 'violet', pink: 'pink', indigo: 'indigo', teal: 'teal' }

// Kartu angka berwarna. tone: default | good | bad | warn | info | pink | indigo | teal
export function StatCard({ label, value, tone = 'default', hint, icon: Icon }) {
  const c = PALETTE[TONE_COLOR[tone] || tone] || PALETTE.sky
  return (
    <div className="adm-stat" style={chipVars(c)}>
      <div className="flex items-start gap-2">
        {Icon && (
          <span className="adm-chip h-7 w-7">
            <Icon size={15} />
          </span>
        )}
        <p className="min-w-0 text-[12px] font-medium leading-snug text-slate-500">{label}</p>
      </div>
      <p className="adm-stat-value mt-1.5" style={{ color: tone === 'default' ? 'var(--ink)' : c.fg }}>
        {value}
      </p>
      {hint && <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{hint}</p>}
    </div>
  )
}

// Tab berbentuk pil berwarna, bisa digeser ke samping di HP (tidak bertumpuk).
export function PillTabs({ tabs, value, onChange, className = 'mt-5' }) {
  return (
    <div className={`-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`} role="tablist">
      {tabs.map((t) => {
        const c = PALETTE[t.color] || PALETTE.sky
        const active = value === t.id
        const Icon = t.icon
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition"
            style={active ? { background: c.fg, borderColor: c.fg, color: '#fff', boxShadow: `0 6px 14px -8px ${c.fg}` } : { background: c.bg, borderColor: 'transparent', color: c.fg }}
          >
            {Icon && <Icon size={13} />}
            {t.label}
          </button>
        )
      })}
    </div>
  )
}

export function ErrorNote({ message }) {
  if (!message) return null
  return <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{message}</p>
}

export function PrintTitle({ title, period }) {
  return (
    <div className="mb-4 hidden text-center print:block">
      <p className="text-base font-bold">Bangsa Media Bali</p>
      <p className="text-sm font-semibold">{title}</p>
      {period && <p className="text-xs">{period}</p>}
    </div>
  )
}

export const periodText = (ym) => `Periode ${monthLabel(ym)}`
