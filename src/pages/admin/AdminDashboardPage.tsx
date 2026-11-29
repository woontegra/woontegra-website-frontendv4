import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowRight,
  CreditCard,
  Eye,
  Mail,
  RefreshCw,
  TrendingUp,
} from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardBody } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/Table'
import { adminOrdersService } from '@/services/adminOrdersService'
import { adminApi } from '@/api/client'
import {
  computePeriodSales,
  DASHBOARD_PERIODS,
  periodRange,
  type DashboardPeriod,
} from '@/utils/adminDashboardPeriod'
import { adminLicensesService } from '@/services/adminLicensesService'
import { adminSaasMembershipsService } from '@/services/adminSaasMembershipsService'
import { adminDownloadStatsService } from '@/services/adminDownloadStatsService'
import { adminCustomersService } from '@/services/adminCustomersService'
import { adminProductsService } from '@/services/adminProductsService'
import { adminContactMessagesService } from '@/services/adminContactMessagesService'
import { siteSettingsService } from '@/services/siteSettingsService'
import { formatMoney } from '@/utils/formatMoney'
import {
  formatDateTime,
  paymentBadgeLabel,
  paymentBadgeTone,
  paymentMethodLabel,
  resolvePaymentBadgeKind,
} from '@/utils/adminOrderUi'
import { buildAdminDashboardData, truncateText } from '@/utils/adminDashboardStats'
import { cn } from '@/lib/cn'

function SectionError({ label }: { label: string }) {
  return <p className="text-sm text-amber-700">{label} yüklenemedi; diğer bölümler gösteriliyor.</p>
}

function StatCard({
  label,
  value,
  href,
  highlight,
}: {
  label: string
  value: string
  href?: string
  highlight?: boolean
}) {
  const body = (
    <Card className={cn(highlight && 'ring-1 ring-amber-200')}>
      <CardBody className="px-3 py-2.5">
        <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500" title={label}>
          {label}
        </p>
        <p className="mt-0.5 text-lg font-semibold leading-tight text-slate-900">{value}</p>
      </CardBody>
    </Card>
  )
  if (href) {
    return (
      <Link to={href} className="block transition hover:opacity-90">
        {body}
      </Link>
    )
  }
  return body
}

/** Dönem grafiği: ciro sütunları, altında ziyaretçi sayısı. Üzerine gelince ayrıntı görünür. */
function PeriodChart({
  buckets,
}: {
  buckets: { key: string; label: string; revenue: number; orders: number; visitors: number }[]
}) {
  const maxRevenue = Math.max(1, ...buckets.map((b) => b.revenue))
  const maxVisitors = Math.max(1, ...buckets.map((b) => b.visitors))
  const labelEvery = buckets.length > 16 ? Math.ceil(buckets.length / 8) : 1
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-3 text-[11px] text-slate-500">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-brand-500" /> Ciro
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-sky-300" /> Ziyaretçi
        </span>
      </div>
      <div className="flex h-36 items-end gap-[3px]">
        {buckets.map((b) => (
          <div
            key={b.key}
            className="group relative flex h-full min-w-0 flex-1 items-end gap-px"
            title={`${b.label}: ${formatMoney(b.revenue)} · ${b.orders} sipariş · ${b.visitors} ziyaretçi`}
          >
            <div
              className="w-1/2 rounded-t-sm bg-brand-500 transition group-hover:bg-brand-600"
              style={{ height: `${b.revenue ? Math.max(3, (b.revenue / maxRevenue) * 100) : 0}%` }}
            />
            <div
              className="w-1/2 rounded-t-sm bg-sky-300 transition group-hover:bg-sky-400"
              style={{ height: `${b.visitors ? Math.max(3, (b.visitors / maxVisitors) * 100) : 0}%` }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-[3px] border-t border-slate-200 pt-1">
        {buckets.map((b, i) => (
          <span key={b.key} className="min-w-0 flex-1 truncate text-center text-[10px] text-slate-500">
            {i % labelEvery === 0 ? b.label : ''}
          </span>
        ))}
      </div>
    </div>
  )
}

export function AdminDashboardPage() {
  const ordersQuery = useQuery({
    queryKey: ['admin', 'orders', 'dashboard'],
    queryFn: () => adminOrdersService.list(),
    retry: 1,
  })

  const [period, setPeriod] = useState<DashboardPeriod>('today')
  const range = useMemo(() => periodRange(period), [period])
  const periodLabel = DASHBOARD_PERIODS.find((p) => p.id === period)?.short ?? ''

  const visitorsQuery = useQuery({
    queryKey: ['admin', 'visitor-stats', range.fromKey, range.toKey],
    queryFn: async () => {
      const res = await adminApi.get<{
        data?: {
          liveVisitors: number
          rangeVisitors: number
          rangePageViews: number
          daily: { day: string; visitors: number; pageViews: number }[]
        }
      }>('/admin/visitor-stats', { params: { from: range.fromKey, to: range.toKey } })
      return res.data?.data ?? null
    },
    placeholderData: (prev) => prev,
    refetchInterval: 30_000,
    retry: 1,
  })

  const licensesQuery = useQuery({
    queryKey: ['admin', 'licenses', 'dashboard'],
    queryFn: () => adminLicensesService.list(),
    retry: 1,
  })

  const saasMembershipsQuery = useQuery({
    queryKey: ['admin', 'saas-memberships', 'dashboard'],
    queryFn: () => adminSaasMembershipsService.list(),
    retry: 1,
  })

  const productsQuery = useQuery({
    queryKey: ['admin', 'products', 'dashboard'],
    queryFn: () => adminProductsService.list(),
    retry: 1,
  })

  const messagesQuery = useQuery({
    queryKey: ['admin', 'contact-messages', 'dashboard'],
    queryFn: () => adminContactMessagesService.list(),
    retry: 1,
  })

  const settingsQuery = useQuery({
    queryKey: ['admin', 'siteSettings', 'dashboard'],
    queryFn: () => siteSettingsService.getAdmin(),
    retry: 1,
  })

  const downloadStatsQuery = useQuery({
    queryKey: ['admin', 'download-stats', 'dashboard'],
    queryFn: () => adminDownloadStatsService.list(),
    retry: 1,
  })

  const customersSummaryQuery = useQuery({
    queryKey: ['admin', 'customers', 'summary', 'dashboard'],
    queryFn: () => adminCustomersService.getSummary(),
    retry: 1,
  })

  const loading =
    ordersQuery.isLoading &&
    licensesQuery.isLoading &&
    saasMembershipsQuery.isLoading &&
    productsQuery.isLoading &&
    messagesQuery.isLoading

  const refetchAll = () => {
    void ordersQuery.refetch()
    void licensesQuery.refetch()
    void saasMembershipsQuery.refetch()
    void productsQuery.refetch()
    void messagesQuery.refetch()
    void settingsQuery.refetch()
    void downloadStatsQuery.refetch()
    void customersSummaryQuery.refetch()
  }

  const isFetching =
    ordersQuery.isFetching ||
    licensesQuery.isFetching ||
    saasMembershipsQuery.isFetching ||
    productsQuery.isFetching ||
    messagesQuery.isFetching ||
    settingsQuery.isFetching ||
    downloadStatsQuery.isFetching ||
    customersSummaryQuery.isFetching

  const dashboard = useMemo(() => {
    if (!ordersQuery.data && !licensesQuery.data && !saasMembershipsQuery.data && !productsQuery.data && !messagesQuery.data) {
      return null
    }
    return buildAdminDashboardData({
      orders: ordersQuery.data ?? [],
      licenses: licensesQuery.data ?? [],
      saasMemberships: saasMembershipsQuery.data ?? [],
      products: productsQuery.data ?? [],
      messages: messagesQuery.data ?? [],
      siteSettings: settingsQuery.data ?? null,
    })
  }, [ordersQuery.data, licensesQuery.data, saasMembershipsQuery.data, productsQuery.data, messagesQuery.data, settingsQuery.data])

  const periodSales = useMemo(
    () => computePeriodSales(ordersQuery.data ?? [], period, range, visitorsQuery.data?.daily ?? []),
    [ordersQuery.data, period, range, visitorsQuery.data],
  )

  const sifreKasasiDownloadTotal = useMemo(() => {
    const row = (downloadStatsQuery.data ?? []).find(
      (item) => item.productKey === 'sifre-kasasi' || item.slug === 'sifre-kasasi',
    )
    return row?.total ?? 0
  }, [downloadStatsQuery.data])

  const allFailed =
    ordersQuery.isError &&
    licensesQuery.isError &&
    saasMembershipsQuery.isError &&
    productsQuery.isError &&
    messagesQuery.isError

  return (
    <div className="w-full min-w-0 space-y-5">
      <PageHeader
        title="Dashboard"
        description="Satış, sipariş, SaaS erişim ve merkezi lisans özetleri."
        actions={
          <>
          <div className="flex flex-wrap rounded-md border border-slate-200 bg-white p-0.5" role="group" aria-label="Dönem">
            {DASHBOARD_PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={cn(
                  'rounded px-2.5 py-1 text-xs font-semibold transition',
                  period === p.id ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={refetchAll} disabled={isFetching}>
            <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
            Yenile
          </Button>
          </>
        }
      />

      {loading ? <LoadingState label="Dashboard yükleniyor…" /> : null}

      {allFailed ? (
        <EmptyState
          title="Dashboard yüklenemedi"
          description="Veriler alınamadı. Oturumunuzun açık olduğundan emin olun ve yenileyin."
        />
      ) : null}

      {!loading && dashboard ? (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            <StatCard
              label="Şu an sitede"
              value={visitorsQuery.data ? String(visitorsQuery.data.liveVisitors) : '—'}
              highlight={(visitorsQuery.data?.liveVisitors ?? 0) > 0}
            />
            <StatCard
              label={`Ziyaretçi · ${periodLabel}`}
              value={visitorsQuery.data ? visitorsQuery.data.rangeVisitors.toLocaleString('tr-TR') : '—'}
            />
            <StatCard
              label={`Sayfa görüntüleme · ${periodLabel}`}
              value={visitorsQuery.data ? visitorsQuery.data.rangePageViews.toLocaleString('tr-TR') : '—'}
            />
            <StatCard label={`Ciro · ${periodLabel}`} value={formatMoney(periodSales.revenue)} href="/admin/orders" />
            <StatCard label={`Sipariş · ${periodLabel}`} value={String(periodSales.orders)} href="/admin/orders" />
            <StatCard label={`Ödenen · ${periodLabel}`} value={String(periodSales.paidOrders)} href="/admin/orders" />
            <StatCard label={`Ort. sipariş · ${periodLabel}`} value={formatMoney(periodSales.avgOrder)} />
            <StatCard
              label="Bekleyen ödeme"
              value={String(dashboard.baseStats.pendingPayment)}
              href="/admin/orders?status=PENDING"
            />
            <StatCard
              label="Havale bekleyen"
              value={String(dashboard.baseStats.bankTransferPending)}
              href="/admin/payments"
            />
            <StatCard
              label="Aktif SaaS aboneliği"
              value={String(dashboard.activeSaasMemberships)}
              href="/admin/saas-subscriptions"
            />
            <StatCard
              label="7 günde bitecek abonelik"
              value={String(dashboard.expiringSoonSaasMemberships)}
              href="/admin/saas-subscriptions"
            />
            <StatCard
              label="Toplam müşteri"
              value={customersSummaryQuery.isError ? '—' : String(customersSummaryQuery.data?.totalCustomers ?? 0)}
              href="/admin/customers"
            />
            <StatCard
              label="Aktif SaaS müşterileri"
              value={customersSummaryQuery.isError ? '—' : String(customersSummaryQuery.data?.activeSaasCustomers ?? 0)}
              href="/admin/customers?filter=has_saas"
            />
            <StatCard
              label="Okunmamış talepler"
              value={String(dashboard.unreadMessages)}
              highlight={dashboard.unreadMessages > 0}
            />
            <StatCard
              label="Şifre Kasası indirme"
              value={downloadStatsQuery.isError ? '—' : String(sifreKasasiDownloadTotal.toLocaleString('tr-TR'))}
              href="/admin/download-stats"
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            {/* Order operations */}
            <Card className="xl:col-span-2">
              <CardBody className="space-y-3 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Sipariş operasyonu</h2>
                    <p className="text-xs text-slate-500">Son siparişler ve hızlı özet filtreler</p>
                  </div>
                  <Link to="/admin/orders" className="text-xs font-medium text-brand-600 hover:underline">
                    Tüm siparişler
                  </Link>
                </div>

                {ordersQuery.isError ? <SectionError label="Siparişler" /> : null}

                <div className="grid gap-2 sm:grid-cols-3">
                  <Link
                    to="/admin/orders?status=PENDING"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm hover:border-brand-200"
                  >
                    <span className="text-slate-500">Ödeme bekleyen</span>
                    <p className="font-semibold text-slate-900">{dashboard.paymentPendingOrders.length}+</p>
                  </Link>
                  <Link
                    to="/admin/payments"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm hover:border-brand-200"
                  >
                    <span className="text-slate-500">Havale bekleyen</span>
                    <p className="font-semibold text-slate-900">{dashboard.bankPendingOrders.length}+</p>
                  </Link>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                    <span className="text-slate-500">Bugün gelen</span>
                    <p className="font-semibold text-slate-900">{dashboard.todayOrderCount}</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <THead>
                      <TR>
                        <TH>Sipariş no</TH>
                        <TH>Müşteri</TH>
                        <TH className="hidden md:table-cell">Ürün</TH>
                        <TH>Tutar</TH>
                        <TH className="hidden sm:table-cell">Ödeme</TH>
                        <TH>Durum</TH>
                        <TH className="hidden lg:table-cell">Tarih</TH>
                        <TH className="w-10"> </TH>
                      </TR>
                    </THead>
                    <TBody>
                      {dashboard.recentOrders.length === 0 ? (
                        <TR>
                          <TD colSpan={8} className="text-center text-sm text-slate-500">
                            Henüz sipariş yok.
                          </TD>
                        </TR>
                      ) : (
                        dashboard.recentOrders.map((row) => {
                          const payKind = resolvePaymentBadgeKind(row)
                          return (
                            <TR key={row.id}>
                              <TD className="whitespace-nowrap font-medium">{row.orderNo}</TD>
                              <TD>
                                <div className="min-w-[8rem] max-w-[10rem] truncate">{row.customerName || '—'}</div>
                              </TD>
                              <TD className="hidden max-w-[10rem] truncate md:table-cell">{row.productSummary || '—'}</TD>
                              <TD className="whitespace-nowrap">{formatMoney(row.total, row.currency)}</TD>
                              <TD className="hidden sm:table-cell">
                                <span className="text-xs text-slate-600">{paymentMethodLabel(row)}</span>
                              </TD>
                              <TD>
                                <Badge tone={paymentBadgeTone(payKind)}>{paymentBadgeLabel(payKind)}</Badge>
                              </TD>
                              <TD className="hidden whitespace-nowrap text-xs text-slate-500 lg:table-cell">
                                {formatDateTime(row.createdAt)}
                              </TD>
                              <TD>
                                <Link
                                  to={`/admin/orders/${encodeURIComponent(row.id)}`}
                                  className="inline-flex text-brand-600 hover:text-brand-700"
                                  title="Detay"
                                >
                                  <Eye className="h-4 w-4" />
                                </Link>
                              </TD>
                            </TR>
                          )
                        })
                      )}
                    </TBody>
                  </Table>
                </div>
              </CardBody>
            </Card>

            <div className="space-y-4">
              {/* Alerts */}
              {dashboard.alerts.length > 0 ? (
              <Card className="border-amber-200 bg-amber-50/50">
                <CardBody className="space-y-2 p-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <h2 className="text-sm font-semibold text-slate-900">Dikkat gerekenler</h2>
                  </div>
                  {dashboard.alerts.length === 0 ? (
                    <p className="text-sm text-slate-600">Şu an dikkat gerektiren kayıt yok.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {dashboard.alerts.map((a) => (
                        <li key={a.id}>
                          {a.href ? (
                            <Link
                              to={a.href}
                              className="flex items-center gap-2 text-sm text-slate-700 hover:text-brand-700"
                            >
                              <Badge tone={a.tone === 'danger' ? 'danger' : a.tone === 'warning' ? 'warning' : 'default'}>
                                !
                              </Badge>
                              {a.message}
                              <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                            </Link>
                          ) : (
                            <span className="text-sm text-slate-700">{a.message}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </CardBody>
              </Card>
              ) : null}
              {/* Contact messages */}
              <Card className={dashboard.unreadMessages > 0 ? 'ring-1 ring-amber-200' : ''}>
                <CardBody className="space-y-3 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-brand-600" />
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900">Son müşteri talepleri</h2>
                        {dashboard.unreadMessages > 0 ? (
                          <p className="text-xs font-medium text-amber-700">{dashboard.unreadMessages} okunmamış</p>
                        ) : (
                          <p className="text-xs text-slate-500">İletişim formu mesajları</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {messagesQuery.isError ? <SectionError label="Müşteri talepleri" /> : null}

                  <div className="overflow-x-auto">
                    <Table>
                      <THead>
                        <TR>
                          <TH>Ad</TH>
                          <TH className="hidden sm:table-cell">E-posta</TH>
                          <TH>Mesaj</TH>
                          <TH className="hidden md:table-cell">Tarih</TH>
                          <TH>Durum</TH>
                        </TR>
                      </THead>
                      <TBody>
                        {dashboard.recentMessages.length === 0 ? (
                          <TR>
                            <TD colSpan={5} className="text-center text-sm text-slate-500">
                              Henüz mesaj yok.
                            </TD>
                          </TR>
                        ) : (
                          dashboard.recentMessages.map((m) => (
                            <TR key={m.id} className={!m.read ? 'bg-amber-50/40' : undefined}>
                              <TD className="font-medium">{m.name || '—'}</TD>
                              <TD className="hidden max-w-[8rem] truncate sm:table-cell">{m.email}</TD>
                              <TD className="max-w-[10rem] truncate text-sm">{truncateText(m.message, 48)}</TD>
                              <TD className="hidden whitespace-nowrap text-xs text-slate-500 md:table-cell">
                                {formatDateTime(m.createdAt)}
                              </TD>
                              <TD>
                                <Badge tone={m.read ? 'default' : 'warning'}>{m.read ? 'Okundu' : 'Yeni'}</Badge>
                              </TD>
                            </TR>
                          ))
                        )}
                      </TBody>
                    </Table>
                  </div>

                  <Link to="/admin/mesajlar" className="text-xs font-medium text-brand-600 hover:underline">
                    Tüm mesajlar →
                  </Link>
                </CardBody>
              </Card>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {/* Sales summary */}
            <Card>
              <CardBody className="space-y-3 p-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-brand-600" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Satış ve ziyaretçi</h2>
                    <p className="text-xs text-slate-500">
                      {DASHBOARD_PERIODS.find((p) => p.id === period)?.label}
                      {periodSales.granularity === 'week' ? ' · haftalık' : periodSales.granularity === 'month' ? ' · aylık' : periodSales.granularity === 'day' ? ' · günlük' : ''}
                    </p>
                  </div>
                </div>

                {ordersQuery.isError ? <SectionError label="Satış verisi" /> : null}

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-md bg-slate-50 px-2.5 py-1.5">
                    <p className="text-[11px] text-slate-500">Ciro</p>
                    <p className="text-base font-semibold">{formatMoney(periodSales.revenue)}</p>
                  </div>
                  <div className="rounded-md bg-slate-50 px-2.5 py-1.5">
                    <p className="text-[11px] text-slate-500">Ödenen sipariş</p>
                    <p className="text-base font-semibold">{periodSales.paidOrders}</p>
                  </div>
                  <div className="rounded-md bg-slate-50 px-2.5 py-1.5">
                    <p className="text-[11px] text-slate-500">Ziyaretçi</p>
                    <p className="text-base font-semibold">
                      {visitorsQuery.data ? visitorsQuery.data.rangeVisitors.toLocaleString('tr-TR') : '—'}
                    </p>
                  </div>
                </div>

                {periodSales.granularity === 'single' ? (
                  <p className="text-xs text-slate-500">Günlük grafik için 7 gün veya daha uzun bir dönem seçin.</p>
                ) : (
                  <PeriodChart buckets={periodSales.buckets} />
                )}
              </CardBody>
            </Card>

            {/* Product performance */}
            <Card>
              <CardBody className="space-y-3 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Ürün performansı</h2>
                    <p className="text-xs text-slate-500">Ödenen siparişler · {periodLabel}</p>
                  </div>
                  <Link to="/admin/products" className="text-xs font-medium text-brand-600 hover:underline">
                    Ürünler
                  </Link>
                </div>

                {productsQuery.isError ? <SectionError label="Ürünler" /> : null}

                <div className="flex flex-wrap gap-2">
                  <Badge tone="success">{dashboard.activeProducts} aktif</Badge>
                  <Badge tone="default">{dashboard.inactiveProducts} pasif</Badge>
                  {dashboard.noPriceProducts.length > 0 ? (
                    <Badge tone="warning">{dashboard.noPriceProducts.length} fiyatsız</Badge>
                  ) : null}
                  {dashboard.activeNotForSaleProducts.length > 0 ? (
                    <Badge tone="warning">{dashboard.activeNotForSaleProducts.length} satışa kapalı</Badge>
                  ) : null}
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <THead>
                      <TR>
                        <TH>Ürün</TH>
                        <TH>Adet</TH>
                        <TH>Ciro</TH>
                      </TR>
                    </THead>
                    <TBody>
                      {periodSales.products.length === 0 ? (
                        <TR>
                          <TD colSpan={3} className="text-center text-sm text-slate-500">
                            Bu dönemde ödenmiş sipariş yok.
                          </TD>
                        </TR>
                      ) : (
                        periodSales.products.map((p) => (
                          <TR key={p.name}>
                            <TD className="max-w-[12rem] truncate">{p.name}</TD>
                            <TD>{p.quantity}</TD>
                            <TD className="whitespace-nowrap">{formatMoney(p.revenue)}</TD>
                          </TR>
                        ))
                      )}
                    </TBody>
                  </Table>
                </div>
              </CardBody>
            </Card>
            {/* License / delivery */}
            <Card>
              <CardBody className="space-y-3 p-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-brand-600" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Teslimatı tamamlanmamış siparişler</h2>
                    <p className="text-xs text-slate-500">
                      Ödemesi alınmış ama müşteriye erişim veya lisans ulaştırılamamış siparişler
                    </p>
                  </div>
                </div>

                {licensesQuery.isError ? <SectionError label="Lisanslar" /> : null}


                <div className="overflow-x-auto">
                  <Table>
                    <THead>
                      <TR>
                        <TH>Sipariş</TH>
                        <TH>Müşteri</TH>
                        <TH>Durum</TH>
                        <TH className="w-10"> </TH>
                      </TR>
                    </THead>
                    <TBody>
                      {dashboard.paidAwaitingLicense.length === 0 &&
                      dashboard.recentOrders.filter((o) => dashboard.licenseByOrderId.has(o.id)).length === 0 ? (
                        <TR>
                          <TD colSpan={4} className="text-center text-sm text-slate-500">
                            Teslimatı yarım kalan sipariş yok.
                          </TD>
                        </TR>
                      ) : (
                        <>
                          {dashboard.paidAwaitingLicense.map((row) => (
                            <TR key={`await-${row.id}`}>
                              <TD className="whitespace-nowrap font-medium">{row.orderNo}</TD>
                              <TD className="max-w-[8rem] truncate">{row.customerEmail}</TD>
                              <TD>
                                <Badge tone="warning">Teslimat tamamlanmadı</Badge>
                              </TD>
                              <TD>
                                <Link
                                  to={`/admin/orders/${encodeURIComponent(row.id)}`}
                                  className="text-xs text-brand-600 hover:underline"
                                >
                                  Detay
                                </Link>
                              </TD>
                            </TR>
                          ))}
                          {dashboard.recentOrders
                            .filter((o) => dashboard.licenseByOrderId.has(o.id))
                            .slice(0, 4)
                            .map((row) => {
                              const licList = dashboard.licenseByOrderId.get(row.id) ?? []
                              const active = licList.some((l) => l.status === 'ACTIVE')
                              return (
                                <TR key={`lic-${row.id}`}>
                                  <TD className="whitespace-nowrap font-medium">{row.orderNo}</TD>
                                  <TD className="max-w-[8rem] truncate">{row.customerEmail}</TD>
                                  <TD>
                                    <Badge tone={active ? 'success' : 'default'}>
                                      {licList.length} merkezi kayıt
                                    </Badge>
                                  </TD>
                                  <TD>
                                    <Link
                                      to={`/admin/orders/${encodeURIComponent(row.id)}`}
                                      className="text-xs text-brand-600 hover:underline"
                                    >
                                      Detay
                                    </Link>
                                  </TD>
                                </TR>
                              )
                            })}
                        </>
                      )}
                    </TBody>
                  </Table>
                </div>

              </CardBody>
            </Card>

          </div>
        </>
      ) : null}
    </div>
  )
}
