import { useMemo, useState } from 'react'
import { Pagination, pageSlice, useAdminPage } from '@/components/ui/Pagination'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, RefreshCw, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/Table'
import { adminOrdersService, type AdminOrderListParams } from '@/services/adminOrdersService'
import { getErrorMessage } from '@/api/client'
import { useToastStore } from '@/store/toastStore'
import type { AdminOrderListItem } from '@/types/order'
import { formatMoney } from '@/utils/formatMoney'
import {
  formatDateTime,
  orderStatusMeta,
  paymentBadgeLabel,
  paymentBadgeTone,
  paymentMethodLabel,
  resolvePaymentBadgeKind,
} from '@/utils/adminOrderUi'

export function AdminOrdersPage() {
  const [page, setPage] = useAdminPage()
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState(searchParams.get('status') ?? '')
  const [paymentProvider, setPaymentProvider] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('')
  const [customerQuery, setCustomerQuery] = useState(searchParams.get('customerQuery') ?? '')
  const [orderNo, setOrderNo] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const params: AdminOrderListParams = useMemo(
    () => ({
      status: status || undefined,
      paymentProvider: paymentProvider || undefined,
      paymentStatus: paymentStatus || undefined,
      customerQuery: customerQuery.trim() || undefined,
      orderNo: orderNo.trim() || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    }),
    [status, paymentProvider, paymentStatus, customerQuery, orderNo, dateFrom, dateTo],
  )

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['admin', 'orders', params],
    queryFn: () => adminOrdersService.list(params),
  })

  const items = data ?? []
  const toast = useToastStore((s) => s.show)
  const queryClient = useQueryClient()
  const [deleteTarget, setDeleteTarget] = useState<AdminOrderListItem | null>(null)
  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminOrdersService.archive(id),
    onSuccess: async () => {
      toast('Sipariş silindi', 'success')
      setDeleteTarget(null)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
    },
    onError: (err) => toast(getErrorMessage(err, 'Sipariş silinemedi'), 'error'),
  })

  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkRunning, setBulkRunning] = useState(false)
  const pageRows = pageSlice(items, page)
  const pageAllSelected = pageRows.length > 0 && pageRows.every((r) => selected.has(r.id))
  const toggleOne = (id: string) =>
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const togglePage = () =>
    setSelected((s) => {
      const next = new Set(s)
      if (pageAllSelected) pageRows.forEach((r) => next.delete(r.id))
      else pageRows.forEach((r) => next.add(r.id))
      return next
    })
  const selectedRows = items.filter((r) => selected.has(r.id))
  const runBulkDelete = async () => {
    setBulkRunning(true)
    let ok = 0
    let failed = 0
    for (const row of selectedRows) {
      try {
        await adminOrdersService.archive(row.id)
        ok += 1
      } catch {
        failed += 1
      }
    }
    setBulkRunning(false)
    setBulkOpen(false)
    setSelected(new Set())
    toast(failed ? `${ok} sipariş silindi, ${failed} sipariş silinemedi` : `${ok} sipariş silindi`, failed ? 'error' : 'success')
    await queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
  }

  return (
    <div className="w-full min-w-0 space-y-6">
      <PageHeader
        title="Siparişler"
        description="Web sitesi siparişleri ve ödeme durumları."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Yenile
          </Button>
        }
      />

      <Card>
        <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input label="Sipariş no" value={orderNo} onChange={(e) => setOrderNo(e.target.value)} />
          <Input
            label="Müşteri / e-posta"
            value={customerQuery}
            onChange={(e) => setCustomerQuery(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Sipariş durumu</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="">Tümü</option>
              <option value="PENDING">Beklemede</option>
              <option value="PROCESSING">İşleniyor</option>
              <option value="PAID">Ödendi</option>
              <option value="FAILED">Başarısız</option>
              <option value="CANCELLED">İptal</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Ödeme yöntemi</label>
            <select
              value={paymentProvider}
              onChange={(e) => setPaymentProvider(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="">Tümü</option>
              <option value="PAYTR">PayTR</option>
              <option value="BANK_TRANSFER">Havale/EFT</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Ödeme durumu</label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="">Tümü</option>
              <option value="PENDING">Bekliyor</option>
              <option value="WAITING_BANK_TRANSFER">Havale bekliyor</option>
              <option value="SUCCESS">Başarılı</option>
            </select>
          </div>
          <Input label="Başlangıç tarihi" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          <Input label="Bitiş tarihi" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </CardBody>
      </Card>

      {isLoading ? <LoadingState label="Siparişler yükleniyor…" /> : null}

      {isError ? (
        <Card className="border-red-200 bg-red-50">
          <CardBody>
            <p className="text-sm text-red-700">{getErrorMessage(error, 'Siparişler yüklenemedi')}</p>
          </CardBody>
        </Card>
      ) : null}

      {!isLoading && !isError && items.length === 0 ? (
        <EmptyState title="Sipariş bulunamadı" description="Filtreleri değiştirin veya henüz sipariş yok." />
      ) : null}

      {selected.size > 0 ? (
        <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <span className="text-sm font-semibold text-red-900">{selected.size} sipariş seçildi</span>
          <Button size="sm" variant="danger" onClick={() => setBulkOpen(true)}>
            <Trash2 className="mr-1.5 h-4 w-4" />
            Seçilenleri sil
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Seçimi kaldır
          </Button>
        </div>
      ) : null}

      {!isLoading && !isError && items.length > 0 ? (
        <Card>
          <CardBody className="overflow-x-auto p-0">
            <Table>
              <THead>
                <TR>
                  <TH className="w-10">
                    <input
                      type="checkbox"
                      checked={pageAllSelected}
                      onChange={togglePage}
                      aria-label="Bu sayfadaki tüm siparişleri seç"
                      className="h-4 w-4"
                    />
                  </TH>
                  <TH>Sipariş no</TH>
                  <TH>Müşteri</TH>
                  <TH>Ürün</TH>
                  <TH>Tutar</TH>
                  <TH>Ödeme</TH>
                  <TH>Ödeme durumu</TH>
                  <TH>Sipariş</TH>
                  <TH>Tarih</TH>
                  <TH className="text-right">İşlem</TH>
                </TR>
              </THead>
              <TBody>
                {pageRows.map((row) => {
                  const orderMeta = orderStatusMeta(row.status)
                  const payKind = resolvePaymentBadgeKind(row)
                  return (
                    <TR key={row.id} className={selected.has(row.id) ? 'bg-red-50/60' : undefined}>
                      <TD>
                        <input
                          type="checkbox"
                          checked={selected.has(row.id)}
                          onChange={() => toggleOne(row.id)}
                          aria-label={`${row.orderNo} siparişini seç`}
                          className="h-4 w-4"
                        />
                      </TD>
                      <TD className="font-mono text-xs">{row.orderNo}</TD>
                      <TD>
                        <div className="min-w-[140px]">
                          <p className="font-medium text-slate-900">{row.customerName}</p>
                          <p className="text-xs text-slate-500">{row.customerEmail}</p>
                        </div>
                      </TD>
                      <TD className="max-w-[180px] truncate text-sm">{row.productSummary}</TD>
                      <TD className="whitespace-nowrap font-medium">{formatMoney(row.total, row.currency)}</TD>
                      <TD>
                        <span className="text-xs text-slate-600">
                          {paymentMethodLabel(row)}
                        </span>
                      </TD>
                      <TD>
                        <Badge tone={paymentBadgeTone(payKind)}>{paymentBadgeLabel(payKind)}</Badge>
                      </TD>
                      <TD>
                        <Badge tone={orderMeta.tone}>{orderMeta.label}</Badge>
                      </TD>
                      <TD className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(row.createdAt)}</TD>
                      <TD className="text-right">
                        <div className="flex justify-end gap-1">
                          <Link to={`/admin/orders/${row.id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                              Detay
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600"
                            onClick={() => setDeleteTarget(row)}
                            aria-label={`${row.orderNo} siparişini sil`}
                          >
                            <Trash2 className="h-4 w-4" />
                            Sil
                          </Button>
                        </div>
                      </TD>
                    </TR>
                  )
                })}
              </TBody>
            </Table>
            <Pagination page={page} total={items.length} onPageChange={setPage} />
          </CardBody>
        </Card>
      ) : null}
      <ConfirmDialog
        open={bulkOpen}
        title={`${selectedRows.length} sipariş silinsin mi?`}
        description={
          <>
            <span className="block max-h-40 overflow-y-auto rounded-md bg-slate-50 px-3 py-2 text-xs">
              {selectedRows.map((r) => (
                <span key={r.id} className="block">
                  {r.orderNo} · {r.customerName || r.customerEmail} · {formatMoney(r.total, r.currency)}
                </span>
              ))}
            </span>
            <span className="mt-2 block">
              Seçilen siparişler listeden, ana ekrandan ve ciro hesaplarından kaldırılacak. Kayıtlar veritabanında arşivlenmiş
              olarak kalır.
            </span>
          </>
        }
        confirmLabel={bulkRunning ? 'Siliniyor…' : 'Hepsini sil'}
        tone="danger"
        loading={bulkRunning}
        onConfirm={() => void runBulkDelete()}
        onCancel={() => setBulkOpen(false)}
      />
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Sipariş silinsin mi?"
        description={
          <>
            <strong>{deleteTarget?.orderNo}</strong> ({deleteTarget?.customerName || deleteTarget?.customerEmail}){' '}
            siparişler listesinden, ana ekrandan ve ciro hesaplarından kaldırılacak. Yasal saklama gereği kayıt
            veritabanında arşivlenmiş olarak kalır. Gerçek bir müşterinin siparişini silmeyin.
          </>
        }
        confirmLabel="Sil"
        tone="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
