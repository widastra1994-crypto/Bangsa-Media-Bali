// Notifikasi push ke HP (Web Push). Perangkat didaftarkan ke tabel
// acc_push_subscriptions lewat RPC push_subscribe; pengiriman dilakukan edge
// function push-dispatch saat ada kejadian (invoice, pembayaran, penawaran, dll).
import { supabase, isSupabaseConfigured } from './supabaseClient'
import { isIos, isStandalone } from './pwa'

const urlB64ToUint8Array = (base64) => {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

export const pushSupported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

// iPhone hanya mendukung push bila aplikasi dipasang ke Layar Utama.
export const pushNeedsInstall = () => isIos() && !isStandalone()

async function registration() {
  const existing = await navigator.serviceWorker.getRegistration('/')
  if (existing) return existing
  return navigator.serviceWorker.register('/sw.js')
}

// 'unsupported' | 'needs-install' | 'denied' | 'off' | 'on'
export async function pushStatus() {
  if (pushNeedsInstall()) return 'needs-install'
  if (!pushSupported() || !isSupabaseConfigured) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  const reg = await navigator.serviceWorker.getRegistration('/')
  const sub = await reg?.pushManager.getSubscription()
  return sub && Notification.permission === 'granted' ? 'on' : 'off'
}

async function publicKey() {
  const { data, error } = await supabase.functions.invoke('push-dispatch', { body: { action: 'public-key' } })
  if (error || !data?.publicKey) throw new Error('Gagal mengambil kunci notifikasi. Coba lagi.')
  return data.publicKey
}

export async function enablePush() {
  if (pushNeedsInstall()) throw new Error('Di iPhone, pasang aplikasi ke Layar Utama dulu, lalu buka dari ikonnya.')
  if (!pushSupported()) throw new Error('Browser ini belum mendukung notifikasi push.')
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Izin notifikasi tidak diberikan.')
  const reg = await registration()
  await navigator.serviceWorker.ready
  const key = await publicKey()
  let sub = await reg.pushManager.getSubscription()
  if (sub) {
    // Langganan lama dengan kunci berbeda -> buat ulang.
    const current = sub.options?.applicationServerKey
    const same = current && btoa(String.fromCharCode(...new Uint8Array(current))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') === key
    if (!same) {
      await sub.unsubscribe()
      sub = null
    }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(key) })
  const j = sub.toJSON()
  const { error } = await supabase.rpc('push_subscribe', {
    p_endpoint: j.endpoint,
    p_p256dh: j.keys?.p256dh,
    p_auth: j.keys?.auth,
    p_user_agent: navigator.userAgent,
  })
  if (error) throw new Error(error.message)
  return true
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration('/')
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return
  await supabase.rpc('push_unsubscribe', { p_endpoint: sub.endpoint })
  await sub.unsubscribe()
}

export async function sendTestPush() {
  const { data, error } = await supabase.rpc('push_test')
  if (error) throw new Error(error.message)
  if (!data) throw new Error('Perangkat ini belum terdaftar. Aktifkan notifikasi dulu.')
  return true
}
