import { useState } from 'react'
import { Pagination, pageSlice, useAdminPage } from '@/components/ui/Pagination'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy, Pencil, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/Table'
import {
  adminCouponsService,
  CAMPAIGN_TYPE_LABEL,
  campaignLinkUrl,
  getErrorMessage,
  type AdminCoupon,
} from '@/services/adminCouponsService'
import { formatMoney } from '@/utils/formatMoney'
import { useToastStore } from '@/store/toastStore'

function discountLabel(row: AdminCoupon): string {
  if (row.discountType === 'percent') return `%${row.discountValue}`
  return formatMoney(row.discountValue)
}

export function AdminCouponListPage() {
  const [page, setPage] = useAdminPage()
  const toast = useToastStore((s) => s.show)
  const queryClient = useQueryClient()
  const [includeArchived, setIncludeArchived] = useState(false)
  const query = useQuery({
    queryKey: ['admin', 'coupons', includeArchived],
    queryFn: () => adminCouponsService.list(includeArchived),
  })
  const archiveMutation = useMutation({
    mutationFn: (id: string) => adminCouponsService.archive(id),
    onSuccess: async () => {
      toast('Kupon silindi', 'success')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] })
    },
    onError: (err) => toast(getErrorMessage(err), 'error'),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kupon Kodları ve Kampanya Linkleri"
        description="Kupon kodu ödeme sayfasında yazılır. Kampanya linki (baro, oda gibi kurumlara) tıklayana indirimi kendiliğinden uygular."
        actions={
          <Link to="/admin/coupons/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Yeni kupon / kampanya linki
            </Button>
          </Link>
        }
      />
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={includeArchived} onChange={(e) => setIncludeArchived(e.target.checked)} />
        Silinenleri göster
      </label>
      {query.isLoading ? <LoadingState label="Kuponlar yükleniyor…" /> : null}
      {query.isError ? <EmptyState title="Kuponlar yüklenemedi" description={getErrorMessage(query.error)} /> : null}
      {query.data && query.data.length === 0 ? <EmptyState title="Kupon yok" description="Yeni kupon ekleyebilirsiniz." /> : null}
      {query.data && query.data.length > 0 ? (
        <Card>
          <CardBody className="overflow-x-auto">
            <Table>
              <THead>
                <TR>
                  <TH>Ad</TH>
                  <TH>Kod / link</TH>
                  <TH>İndirim</TH>
                  <TH>Ürün</TH>
                  <TH>Durum</TH>
                  <TH>İşlem</TH>
                </TR>
              </THead>
              <TBody>
                {pageSlice(query.data, page).map((row) => (
                  <TR key={row.id}>
                    <TD>
                      <div className="font-medium">{row.name}</div>
                      {row.campaignType ? (
                        <div className="text-xs text-slate-500">
                          {CAMPAIGN_TYPE_LABEL[row.campaignType]}
                          {row.institutionName ? ` · ${row.institutionName}` : ''}
                        </div>
                      ) : null}
                    </TD>
                    <TD>
                      <div className="font-mono text-xs">{row.code}</div>
                      {row.campaignType ? (
                        <button
                          type="button"
                          className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline"
                          onClick={() => {
                            void navigator.clipboard?.writeText(campaignLinkUrl(row.code))
                            toast('Link kopyalandı', 'success')
                          }}
                        >
                          <Copy className="h-3 w-3" />
                          Linki kopyala
                        </button>
                      ) : null}
                    </TD>
                    <TD>{discountLabel(row)}</TD>
                    <TD className="text-xs">
                      {row.productIds.length === 0 ? 'Tüm ürünler' : row.products.map((p) => p.name).join(', ')}
                    </TD>
                    <TD>
                      {row.archivedAt ? (
                        <Badge>Arşiv</Badge>
                      ) : row.isActive ? (
                        <Badge tone="success">Aktif</Badge>
                      ) : (
                        <Badge tone="warning">Pasif</Badge>
                      )}
                    </TD>
                    <TD>
                      <div className="flex gap-2">
                        <Link to={`/admin/coupons/${row.id}/edit`} className="text-sm text-emerald-700 hover:underline">
                          <Pencil className="inline h-4 w-4" /> Düzenle
                        </Link>
                        {!row.archivedAt ? (
                          <button
                            type="button"
                            className="text-sm text-red-600 hover:underline"
                            onClick={() => {
                              if (window.confirm(`${row.name || row.code} kuponu silinsin mi? Müşteriler bu kodu artık kullanamaz.`))
                                archiveMutation.mutate(row.id)
                            }}
                          >
                            Sil
                          </button>
                        ) : null}
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <Pagination page={page} total={query.data.length} onPageChange={setPage} />
          </CardBody>
        </Card>
      ) : null}
    </div>
  )
}
