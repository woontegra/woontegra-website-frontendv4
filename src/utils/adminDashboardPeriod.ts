import type { AdminOrderListItem } from '@/types/order'

/** Ana ekranda seçilebilen dönemler. */
export type DashboardPeriod = 'today' | 'yesterday' | '7d' | '30d' | '90d' | '365d'

export const DASHBOARD_PERIODS: { id: DashboardPeriod; label: string; short: string }[] = [
  { id: 'today', label: 'Bugün', short: 'bugün' },
  { id: 'yesterday', label: 'Dün', short: 'dün' },
  { id: '7d', label: 'Son 7 gün', short: 'son 7 gün' },
  { id: '30d', label: 'Son 30 gün', short: 'son 30 gün' },
  { id: '90d', label: 'Son 3 ay', short: 'son 3 ay' },
  { id: '365d', label: 'Son 1 yıl', short: 'son 1 yıl' },
]

export type PeriodRange = { from: Date; to: Date; fromKey: string; toKey: string }

/** Yerel takvim günü anahtarı (YYYY-MM-DD). */
export function dayKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function periodRange(period: DashboardPeriod, now = new Date()): PeriodRange {
  const today = startOfDay(now)
  let from = today
  let to = now
  if (period === 'yesterday') {
    from = addDays(today, -1)
    to = new Date(today.getTime() - 1)
  } else if (period === '7d') from = addDays(today, -6)
  else if (period === '30d') from = addDays(today, -29)
  else if (period === '90d') from = addDays(today, -89)
  else if (period === '365d') from = addDays(today, -364)
  return { from, to, fromKey: dayKey(from), toKey: dayKey(to) }
}

export type PeriodBucket = { key: string; label: string; revenue: number; orders: number; visitors: number }

export type ProductRow = { name: string; quantity: number; revenue: number }

export type PeriodSales = {
  revenue: number
  orders: number
  paidOrders: number
  avgOrder: number
  buckets: PeriodBucket[]
  products: ProductRow[]
  granularity: 'single' | 'day' | 'week' | 'month'
}

function isPaid(o: AdminOrderListItem): boolean {
  const st = o.status.toUpperCase()
  return st === 'PAID' || st === 'PROCESSING'
}

function inRange(iso: string | null | undefined, r: PeriodRange): Date | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d >= r.from && d <= r.to ? d : null
}

const fmtDay = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' })
const fmtMonth = new Intl.DateTimeFormat('tr-TR', { month: 'short', year: '2-digit' })

function bucketOf(d: Date, period: DashboardPeriod, r: PeriodRange): { key: string; label: string } {
  if (period === '90d') {
    const weekIndex = Math.floor((startOfDay(d).getTime() - r.from.getTime()) / (7 * 86_400_000))
    const weekStart = addDays(r.from, weekIndex * 7)
    return { key: `w${weekIndex}`, label: fmtDay.format(weekStart) }
  }
  if (period === '365d') {
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: fmtMonth.format(d) }
  }
  return { key: dayKey(d), label: fmtDay.format(d) }
}

function emptyBuckets(period: DashboardPeriod, r: PeriodRange): PeriodBucket[] {
  const out: PeriodBucket[] = []
  const seen = new Set<string>()
  for (let d = new Date(r.from); d <= r.to; d = addDays(d, 1)) {
    const b = bucketOf(d, period, r)
    if (seen.has(b.key)) continue
    seen.add(b.key)
    out.push({ ...b, revenue: 0, orders: 0, visitors: 0 })
  }
  return out
}

/** Seçilen dönemin satış özeti. Ciro ödeme tarihine, sipariş sayısı sipariş tarihine göre hesaplanır. */
export function computePeriodSales(
  orders: AdminOrderListItem[],
  period: DashboardPeriod,
  r: PeriodRange,
  visitorsDaily: { day: string; visitors: number }[] = [],
): PeriodSales {
  const granularity: PeriodSales['granularity'] =
    period === 'today' || period === 'yesterday' ? 'single' : period === '90d' ? 'week' : period === '365d' ? 'month' : 'day'
  const buckets = granularity === 'single' ? [] : emptyBuckets(period, r)
  const byKey = new Map(buckets.map((b) => [b.key, b]))
  const products = new Map<string, ProductRow>()
  let revenue = 0
  let ordersCount = 0
  let paidOrders = 0

  for (const o of orders) {
    const created = inRange(o.createdAt, r)
    if (created) {
      ordersCount += 1
      const b = byKey.get(bucketOf(created, period, r).key)
      if (b) b.orders += 1
    }
    if (!isPaid(o)) continue
    const paidAt = inRange(o.paidAt || o.createdAt, r)
    if (!paidAt) continue
    paidOrders += 1
    revenue += o.total
    const b = byKey.get(bucketOf(paidAt, period, r).key)
    if (b) b.revenue += o.total
    const name = o.productSummary.trim() || 'Ürün'
    const p = products.get(name) ?? { name, quantity: 0, revenue: 0 }
    p.quantity += Math.max(1, o.itemCount)
    p.revenue += o.total
    products.set(name, p)
  }

  for (const v of visitorsDaily) {
    const [y, m, d] = v.day.split('-').map(Number)
    const date = new Date(y, m - 1, d)
    const b = byKey.get(bucketOf(date, period, r).key)
    if (b) b.visitors += v.visitors
  }

  return {
    revenue,
    orders: ordersCount,
    paidOrders,
    avgOrder: paidOrders ? revenue / paidOrders : 0,
    buckets,
    products: [...products.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 8),
    granularity,
  }
}
