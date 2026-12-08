// Warna ceria untuk website utama (sama dengan palet admin & portal klien).
// fun(i) memberi warna bergiliran supaya kartu/ikon yang berderet tampil warna-warni.
//   .bg    = latar pastel
//   .fg    = warna utama (ikon, garis, angka besar)
//   .text  = versi lebih gelap untuk teks kecil di atas latar pastel (kontras >= 4.5:1)
//   .solid = latar pekat untuk teks putih (kontras >= 4.5:1)
import { PALETTE } from '../admin/tabColors'

const TEXT = {
  sky: '#0369a1', pink: '#be185d', amber: '#92400e', violet: '#7446d8', emerald: '#047857', orange: '#9a3412', teal: '#0f766e', indigo: '#4b50e0', blue: '#1d4ed8', rose: '#be123c', lime: '#3f6212', fuchsia: '#a21caf',
}
const SOLID = {
  sky: '#0369a1', pink: '#be185d', amber: '#b45309', violet: '#6d28d9', emerald: '#047857', orange: '#c2410c', teal: '#0f766e', indigo: '#4338ca', blue: '#1d4ed8', rose: '#be123c', lime: '#3f6212', fuchsia: '#a21caf',
}

export const FUN_ORDER = ['sky', 'pink', 'amber', 'violet', 'emerald', 'orange', 'teal', 'indigo']
export const color = (key) => ({ ...(PALETTE[key] || PALETTE.sky), text: TEXT[key] || TEXT.sky, solid: SOLID[key] || SOLID.sky })
export const fun = (i) => color(FUN_ORDER[((i % FUN_ORDER.length) + FUN_ORDER.length) % FUN_ORDER.length])
export { PALETTE }
