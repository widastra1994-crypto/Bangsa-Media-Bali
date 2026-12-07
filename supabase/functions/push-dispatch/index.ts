// Pengirim notifikasi push (Web Push) Bangsa Media Bali.
// - POST {} (dipanggil trigger DB / cron): kirim semua antrean acc_push_queue.
// - POST {"action":"public-key"}: kembalikan kunci publik VAPID untuk browser.
// Kunci VAPID dibuat otomatis sekali dan disimpan di acc_push_config
// (hanya bisa dibaca service role). Fungsi ini tidak menerima isi pesan dari
// luar: pesan hanya berasal dari antrean di database, jadi aman dipanggil publik.
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
})

let vapidReady: string | null = null
async function setupVapid(): Promise<string> {
  if (vapidReady) return vapidReady
  let { data, error } = await sb.from('acc_push_config').select('public_key, private_key, subject').eq('id', 1).maybeSingle()
  if (error) throw error
  if (!data) {
    const keys = webpush.generateVAPIDKeys()
    await sb.from('acc_push_config').upsert({ id: 1, public_key: keys.publicKey, private_key: keys.privateKey }, { onConflict: 'id', ignoreDuplicates: true })
    ;({ data, error } = await sb.from('acc_push_config').select('public_key, private_key, subject').eq('id', 1).single())
    if (error) throw error
  }
  webpush.setVapidDetails(data!.subject, data!.public_key, data!.private_key)
  vapidReady = data!.public_key
  return vapidReady
}

type Sub = { endpoint: string; p256dh: string; auth: string }
type Job = { id: number; title: string; body: string | null; url: string | null; tag: string | null; subs: Sub[] }

async function sendJob(job: Job) {
  const payload = JSON.stringify({ title: job.title, body: job.body || '', url: job.url || '/app', tag: job.tag || undefined })
  let ok = 0
  const errors: string[] = []
  await Promise.all(
    (job.subs || []).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24, urgency: 'high' })
        ok++
        await sb.from('acc_push_subscriptions').update({ last_success_at: new Date().toISOString() }).eq('endpoint', s.endpoint)
      } catch (e) {
        const code = (e as { statusCode?: number })?.statusCode
        if (code === 404 || code === 410) {
          // Perangkat sudah mencabut izin / langganan kedaluwarsa.
          await sb.from('acc_push_subscriptions').delete().eq('endpoint', s.endpoint)
        } else {
          const body = (e as { body?: string })?.body || (e as Error)?.message || String(e)
          errors.push(`${code ?? ''} ${body}`.trim().slice(0, 200))
        }
      }
    }),
  )
  await sb.from('acc_push_queue').update({ sent_count: ok, error: errors.length ? errors.join(' | ').slice(0, 1000) : null }).eq('id', job.id)
  return ok
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const publicKey = await setupVapid()
    let action = ''
    try {
      action = (await req.json())?.action || ''
    } catch {
      /* body kosong */
    }
    if (action === 'public-key') return json({ publicKey })

    let sent = 0
    let jobs = 0
    for (let round = 0; round < 10; round++) {
      const { data, error } = await sb.rpc('push_claim', { p_limit: 25 })
      if (error) throw error
      if (!data?.length) break
      for (const job of data as Job[]) {
        jobs++
        sent += await sendJob(job)
      }
    }
    return json({ ok: true, jobs, sent })
  } catch (e) {
    return json({ ok: false, error: (e as Error)?.message || String(e) }, 500)
  }
})
