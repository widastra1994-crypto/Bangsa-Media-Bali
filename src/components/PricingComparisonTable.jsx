import { Fragment } from 'react'
import { Check, Minus } from 'lucide-react'
import { color, fun } from '../lib/funColors'

const TIER_COLORS = ['sky', 'violet', 'pink', 'emerald', 'orange']
// Paket unggulan ("Paling Populer") tetap emas, sama dengan kartunya.
const GOLD = { bg: '#fef3c7', fg: '#b45309' }

function CellValue({ value, c }) {
  if (value === '✓')
    return (
      <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full" style={{ background: c.bg, color: c.fg }}>
        <Check size={14} strokeWidth={3} />
      </span>
    )
  if (value === '–' || value === '-') return <Minus size={14} className="mx-auto text-slate-400" />
  return <span className="text-slate-800">{value}</span>
}

export default function PricingComparisonTable({ category }) {
  return (
    <div className="glass-panel overflow-hidden rounded-2xl border border-sky-100">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-gradient-to-r from-sky-50 via-violet-50 to-pink-50">
              <th className="p-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Fitur</th>
              {category.tiers.map((tier, i) => {
                const c = color(TIER_COLORS[i % TIER_COLORS.length])
                return (
                  <th key={tier.id} className="p-4 text-center">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${tier.highlight ? 'bg-gold text-navy-950' : 'text-white'}`}
                      style={tier.highlight ? undefined : { background: c.solid }}
                    >
                      {tier.name}
                    </span>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {category.comparisonGroups.map((group, gi) => (
              <Fragment key={group.id}>
                <tr className="border-b border-slate-200" style={{ background: fun(gi + 2).bg }}>
                  <td colSpan={category.tiers.length + 1} className="p-3 pl-4 text-xs font-bold uppercase tracking-wide" style={{ color: fun(gi + 2).text }}>
                    {group.title}
                  </td>
                </tr>
                {group.rows.map((row) => (
                  <tr key={row.id} className="border-b border-slate-100 hover:bg-sky-50">
                    <td className="p-4 text-slate-600">{row.label}</td>
                    {row.values.map((value, idx) => (
                      <td key={idx} className="p-4 text-center">
                        <CellValue value={value} c={category.tiers[idx]?.highlight ? GOLD : color(TIER_COLORS[idx % TIER_COLORS.length])} />
                      </td>
                    ))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
