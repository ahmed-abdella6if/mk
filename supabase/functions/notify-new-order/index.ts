// Sends a Web Push notification to every admin device when a new order is placed.
// Called only by the database (pg_net) with the shared NOTIFY_SECRET header.
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2.46.1'

const SECRET = Deno.env.get('NOTIFY_SECRET')!
const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
})

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') || 'https://github.com/ahmed-abdella6if/mk',
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!,
)

const fmt = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(Number(n || 0))

Deno.serve(async (req) => {
  if (req.method !== 'POST' || req.headers.get('x-notify-secret') !== SECRET) {
    return new Response('unauthorized', { status: 401 })
  }
  const { order_id, test } = await req.json().catch(() => ({}))

  let payload: Record<string, unknown>
  if (test) {
    payload = {
      title: 'إشعار تجريبي من MK 🔔',
      body: 'الإشعارات شغالة! هتوصلك رسالة زي دي مع كل طلب جديد.',
      url: '/admin/orders',
      tag: 'mk-test',
    }
  } else {
    const { data: order } = await sb
      .from('orders')
      .select('id, order_number, customer_name, governorate, total, order_items(product_name, quantity)')
      .eq('id', order_id)
      .maybeSingle()
    if (!order) return new Response('order not found', { status: 404 })
    const items = (order.order_items || []).map((i: { product_name: string; quantity: number }) => `${i.product_name} ×${i.quantity}`)
    payload = {
      title: `🛒 طلب جديد #${order.order_number}`,
      body: `${order.customer_name} — ${order.governorate}\nالإجمالي: ${fmt(order.total)} ج.م\n${items.slice(0, 3).join('، ')}${items.length > 3 ? '…' : ''}`,
      url: `/admin/orders/${order.id}`,
      tag: `order-${order.id}`,
    }
  }

  const { data: subs } = await sb.from('push_subscriptions').select('id, endpoint, p256dh, auth')
  let sent = 0
  const gone: string[] = []
  await Promise.all(
    (subs || []).map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(payload),
          { TTL: 60 * 60 * 24, urgency: 'high' },
        )
        sent++
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) gone.push(s.id) // device unsubscribed / expired
        else console.error('push failed', code, (e as Error).message)
      }
    }),
  )
  if (gone.length) await sb.from('push_subscriptions').delete().in('id', gone)

  return Response.json({ sent, removed: gone.length, devices: subs?.length || 0 })
})
