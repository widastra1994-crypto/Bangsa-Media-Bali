import { useEffect, useMemo, useState } from 'react'
import { Briefcase, Coins, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { invoiceOutstanding } from '../../lib/invoiceUtils'
import { PALETTE, chipVars } from '../tabColors'

const idr = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0)

function StatCard({ icon: Icon, label, value, color }) {
  const c = PALETTE[color]
  return (
    <div className="adm-stat" style={chipVars(c)}>
      <span className="adm-chip mb-3 h-9 w-9">
        <Icon size={18} />
      </span>
      <p className="adm-stat-value" style={{ color: c.fg }}>
        {value}
      </p>
      <p className="mt-1 text-[12px] leading-snug text-slate-500">{label}</p>
    </div>
  )
}

export default function AccountingDashboard() {
  const [invoices, setInvoices] = useState([])
  const [payments, setPayments] = useState([])
  const [expenses, setExpenses] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      supabase.from('acc_invoices').select('*'),
      supabase.from('acc_payments').select('*'),
      supabase.from('acc_expenses').select('*'),
      supabase.from('acc_projects').select('*'),
    ]).then(([inv, pay, exp, proj]) => {
      setInvoices(inv.data || [])
      setPayments(pay.data || [])
      setExpenses(exp.data || [])
      setProjects(proj.data || [])
      setLoading(false)
    })
  }, [])

  const stats = useMemo(() => {
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const piutang = invoices
      .filter((i) => ['sent', 'partial', 'overdue'].includes(i.status))
      .reduce((s, i) => s + invoiceOutstanding(i), 0)

    const kasMasukBulanIni = payments.filter((p) => new Date(p.payment_date) >= startOfMonth).reduce((s, p) => s + Number(p.amount_paid), 0)

    const bebanBulanIni = expenses.filter((e) => new Date(e.expense_date) >= startOfMonth).reduce((s, e) => s + Number(e.amount), 0)

    const labaBersihBulanIni = kasMasukBulanIni - bebanBulanIni

    const proyekAktif = projects.filter((p) => ['planning', 'in_progress'].includes(p.status)).length

    return { piutang, kasMasukBulanIni, bebanBulanIni, labaBersihBulanIni, proyekAktif }
  }, [invoices, payments, expenses, projects])

  return (
    <div>
      <h2 className="text-lg font-semibold text-white">Dashboard Akunting</h2>
      <p className="mt-1 text-sm text-slate-400">Ringkasan kas riil bulan berjalan (cash-basis) dan status piutang.</p>

      {loading ? (
        <p className="mt-6 text-sm text-slate-400">Memuat data...</p>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          <StatCard icon={TrendingUp} label="Kas Masuk Bulan Ini" value={idr(stats.kasMasukBulanIni)} color="emerald" />
          <StatCard icon={TrendingDown} label="Beban Bulan Ini" value={idr(stats.bebanBulanIni)} color="rose" />
          <StatCard
            icon={Coins}
            label="Laba Bersih Bulan Ini (Cash-Basis)"
            value={idr(stats.labaBersihBulanIni)}
            color={stats.labaBersihBulanIni >= 0 ? 'violet' : 'rose'}
          />
          <StatCard icon={Wallet} label="Sisa Piutang Belum Lunas" value={idr(stats.piutang)} color="amber" />
          <StatCard icon={Briefcase} label="Proyek Aktif" value={stats.proyekAktif} color="sky" />
        </div>
      )}

      <p className="mt-6 text-xs text-slate-500">
        Catatan: laba bersih dihitung murni dari kas masuk riil (deposit + pelunasan) dikurangi beban keluar riil, sesuai prinsip cash-basis accounting.
        Piutang yang belum lunas tidak diakui sebagai kas dan otomatis tetap tercatat sampai dibayar.
      </p>
    </div>
  )
}
