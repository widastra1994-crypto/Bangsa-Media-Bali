// Warna ceria untuk ikon setiap menu admin (chip berwarna di sidebar, bilah
// bawah HP, judul halaman) dan kartu angka. Dipakai lewat CSS variable supaya
// tidak ikut "dipetakan ulang" oleh tema terang admin.
export const PALETTE = {
  blue: { fg: '#1d6fe0', bg: '#e3efff' },
  emerald: { fg: '#0c9467', bg: '#d9f6ea' },
  violet: { fg: '#7446d8', bg: '#eee6ff' },
  pink: { fg: '#d63a7c', bg: '#ffe3ef' },
  amber: { fg: '#b87300', bg: '#fff0cc' },
  orange: { fg: '#e05a12', bg: '#ffe7d8' },
  teal: { fg: '#0b8f84', bg: '#d4f4ef' },
  sky: { fg: '#0789cc', bg: '#d9f1fd' },
  rose: { fg: '#dc3249', bg: '#ffe2e6' },
  indigo: { fg: '#4b50e0', bg: '#e4e6ff' },
  lime: { fg: '#4f8f0b', bg: '#e8f6d2' },
  fuchsia: { fg: '#b03ac2', bg: '#fae2fd' },
}

const TAB_COLOR = {
  'acc-dashboard': 'blue',
  'acc-master': 'indigo',
  'acc-profitability': 'emerald',
  'acc-quotations': 'violet',
  'acc-transaction': 'pink',
  'acc-projects': 'amber',
  'acc-assets': 'sky',
  'acc-staff-progress': 'teal',
  'acc-time-logs': 'orange',
  'acc-contracts': 'fuchsia',
  'acc-invoices': 'emerald',
  'acc-vendor-bills': 'rose',
  'acc-subscriptions': 'violet',
  'acc-expenses': 'orange',
  'acc-commissions': 'pink',
  'acc-bank': 'teal',
  'acc-payroll': 'lime',
  'acc-payroll-settings': 'amber',
  'gl-recap': 'blue',
  'gl-profit-loss': 'emerald',
  'gl-balance-sheet': 'violet',
  'gl-cash-flow': 'sky',
  'gl-ledger': 'amber',
  'gl-trial-balance': 'indigo',
  'gl-journal': 'pink',
  'gl-accounts': 'teal',
  'gl-closing': 'rose',
  'acc-tax': 'orange',
  'acc-audit': 'indigo',
  'acc-users': 'fuchsia',
  'my-payslips': 'lime',
  analytics: 'blue',
  brand: 'pink',
  hero: 'amber',
  services: 'violet',
  pricing: 'emerald',
  calculator: 'orange',
  portfolio: 'sky',
  testimonials: 'rose',
  blog: 'indigo',
  advantages: 'amber',
  about: 'teal',
  contact: 'lime',
  assistant: 'fuchsia',
}

const KEYS = Object.keys(PALETTE)

export function tabColor(id = '') {
  const name = TAB_COLOR[id]
  if (name) return PALETTE[name]
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[KEYS[h % KEYS.length]]
}

export const chipVars = (c) => ({ '--chip-fg': c.fg, '--chip-bg': c.bg })
export const tabChip = (id) => chipVars(tabColor(id))
