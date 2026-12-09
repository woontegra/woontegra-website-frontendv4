import { Fragment, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { adminApi, getErrorMessage } from '@/api/client'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination, pageSlice, useAdminPage } from '@/components/ui/Pagination'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/Table'
import { formatDateTime } from '@/utils/adminOrderUi'

/** Ticari elektronik ileti onayı veren (ve sonradan geri alan) kişilerin kaydı. */

type ConsentRecord = {
  email: string
  name: string
  phone: string
  status: string
  source: string
  consentText: string
  ip: string
  grantedAt: string | null
  revokedAt: string | null
}

type Filter = 'granted' | 'revoked' | 'all'

type Donem = 'bugun' | 'dun' | '7' | '30' | 'tumu'

const DONEMLER: [Donem, string][] = [
  ['bugun', 'Bugün'],
  ['dun', 'Dün'],
  ['7', 'Son 7 gün'],
  ['30', 'Son 30 gün'],
  ['tumu', 'Tüm zamanlar'],
]

/** Onay tarihi seçilen döneme giriyor mu (bilgisayarın yerel saatine göre gün başı). */
function donemde(tarih: string | null, donem: Donem): boolean {
  if (donem === 'tumu') return true
  if (!tarih) return false
  const t = new Date(tarih).getTime()
  const bugun = new Date()
  bugun.setHours(0, 0, 0, 0)
  const gun = 24 * 60 * 60 * 1000
  const b = bugun.getTime()
  if (donem === 'bugun') return t >= b
  if (donem === 'dun') return t >= b - gun && t < b
  return t >= b - (Number(donem) - 1) * gun
}

function csvHucre(v: string): string {
  return /[";\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

function csvIndir(rows: ConsentRecord[]) {
  const baslik = ['Ad Soyad', 'E-posta', 'Telefon', 'Durum', 'Nereden', 'Onay tarihi', 'Geri alma tarihi', 'IP', 'Onay metni']
  const satirlar = rows.map((r) => [
    r.name,
    r.email,
    r.phone,
    r.status === 'granted' ? 'Onay var' : 'Geri aldı',
    r.source,
    r.grantedAt ? formatDateTime(r.grantedAt) : '',
    r.revokedAt ? formatDateTime(r.revokedAt) : '',
    r.ip,
    r.consentText,
  ])
  const metin = [baslik, ...satirlar].map((s) => s.map((h) => csvHucre(String(h ?? ''))).join(';')).join('\r\n')
  const blob = new Blob(['﻿' + metin], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `ileti-onaylari-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function AdminConsentsPage() {
  const query = useQuery({
    queryKey: ['admin', 'email', 'consents'],
    queryFn: async () => {
      const res = await adminApi.get<{ data?: ConsentRecord[] }>('/admin/email/consents', { timeout: 60_000 })
      return res.data?.data ?? []
    },
  })
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('granted')
  const [donem, setDonem] = useState<Donem>('tumu')
  const [acik, setAcik] = useState<string | null>(null)
  const [page, setPage] = useAdminPage()

  const tumKayitlar = query.data ?? []
  const all = useMemo(() => tumKayitlar.filter((r) => donemde(r.grantedAt, donem)), [tumKayitlar, donem])
  const rows = useMemo(() => {
    const term = q.trim().toLocaleLowerCase('tr-TR')
    return all.filter(
      (r) =>
        (filter === 'all' || r.status === filter) &&
        (!term ||
          r.email.includes(term) ||
          r.name.toLocaleLowerCase('tr-TR').includes(term) ||
          r.phone.replace(/\D/g, '').includes(term.replace(/\D/g, '') || '§')),
    )
  }, [all, q, filter])
  useEffect(() => setPage(1), [q, filter, donem, setPage])

  return (
    <div>
      <PageHeader
        title="İleti Onayları"
        description="Telefon, SMS ve e-posta ile ticari ileti gönderilmesine onay veren kişiler. Her kayıtta onay tarihi, IP adresi ve onaylanan metin saklanır."
        actions={
          <Button size="sm" variant="secondary" disabled={rows.length === 0} onClick={() => csvIndir(rows)}>
            <Download className="mr-1.5 h-4 w-4" />
            Excel'e indir
          </Button>
        }
      />
      {query.isLoading ? (
        <LoadingState label="Onaylar yükleniyor…" />
      ) : query.isError ? (
        <EmptyState title="Yüklenemedi" description={getErrorMessage(query.error)} />
      ) : (
        <Card>
          <CardBody className="space-y-3 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-medium text-slate-500">Onay tarihi:</span>
              {DONEMLER.map(([id, label]) => (
                <Button key={id} size="sm" variant={donem === id ? 'primary' : 'secondary'} onClick={() => setDonem(id)}>
                  {label}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                className="h-9 w-full max-w-xs rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none"
                placeholder="Ad, e-posta veya telefon ara…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              {(
                [
                  ['granted', `Onay veren (${all.filter((r) => r.status === 'granted').length})`],
                  ['revoked', `Geri alan (${all.filter((r) => r.status === 'revoked').length})`],
                  ['all', `Tümü (${all.length})`],
                ] as const
              ).map(([id, label]) => (
                <Button key={id} size="sm" variant={filter === id ? 'primary' : 'secondary'} onClick={() => setFilter(id)}>
                  {label}
                </Button>
              ))}
            </div>
            {rows.length === 0 ? (
              <EmptyState title="Kayıt yok" description="Bu filtreye uyan onay kaydı bulunmuyor." />
            ) : (
              <Table>
                <THead>
                  <TR>
                    <TH>Ad Soyad</TH>
                    <TH>E-posta</TH>
                    <TH>Telefon</TH>
                    <TH>Nereden</TH>
                    <TH>Onay tarihi</TH>
                    <TH>Durum</TH>
                    <TH>Kanıt</TH>
                  </TR>
                </THead>
                <TBody>
                  {pageSlice(rows, page).map((r) => (
                    <Fragment key={r.email}>
                      <TR>
                        <TD className="font-medium">{r.name || '—'}</TD>
                        <TD>{r.email}</TD>
                        <TD className="whitespace-nowrap">{r.phone || '—'}</TD>
                        <TD className="text-xs text-slate-600">{r.source || '—'}</TD>
                        <TD className="whitespace-nowrap text-xs">{r.grantedAt ? formatDateTime(r.grantedAt) : '—'}</TD>
                        <TD>
                          {r.status === 'granted' ? (
                            <Badge tone="success">Onay var</Badge>
                          ) : (
                            <Badge tone="danger">
                              Geri aldı{r.revokedAt ? ` (${formatDateTime(r.revokedAt)})` : ''}
                            </Badge>
                          )}
                        </TD>
                        <TD>
                          <button
                            type="button"
                            className="text-xs font-medium text-brand-700 hover:underline"
                            onClick={() => setAcik(acik === r.email ? null : r.email)}
                          >
                            {acik === r.email ? 'Gizle' : 'Göster'}
                          </button>
                        </TD>
                      </TR>
                      {acik === r.email ? (
                        <TR>
                          <TD colSpan={7} className="bg-slate-50 text-xs text-slate-700">
                            <div>
                              <span className="font-semibold">Onaylanan metin:</span> {r.consentText || '—'}
                            </div>
                            <div className="mt-1">
                              <span className="font-semibold">IP adresi:</span> {r.ip || '—'}
                            </div>
                          </TD>
                        </TR>
                      ) : null}
                    </Fragment>
                  ))}
                </TBody>
              </Table>
            )}
            <Pagination page={page} total={rows.length} onPageChange={setPage} />
          </CardBody>
        </Card>
      )}
    </div>
  )
}
