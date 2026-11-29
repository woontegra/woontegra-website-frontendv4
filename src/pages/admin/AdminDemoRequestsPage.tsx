import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { MessageCircle } from 'lucide-react'
import { adminApi, getErrorMessage } from '@/api/client'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination, pageSlice, useAdminPage } from '@/components/ui/Pagination'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/Table'
import { AdminBhDemoRequestsPage } from '@/pages/admin/bh/AdminBhDemoRequestsPage'
import { adminCustomersService } from '@/services/adminCustomersService'
import { adminSaasMembershipsService } from '@/services/adminSaasMembershipsService'
import { formatDateTime } from '@/utils/adminOrderUi'

type Tab = 'bh' | 'mk' | 'koopplus' | 'aktuerya'

const TABS: { id: Tab; label: string }[] = [
  { id: 'bh', label: 'Bilirkişi Hesap' },
  { id: 'mk', label: 'Müvekkil Kasa' },
  { id: 'koopplus', label: 'KoopPlus' },
  { id: 'aktuerya', label: 'Aktüerya' },
]

function whatsappHref(phone: string | null | undefined): string | null {
  if (!phone) return null
  let digits = phone.replace(/\D/g, '')
  if (digits.startsWith('0')) digits = `9${digits}`
  else if (digits.length === 10) digits = `90${digits}`
  return digits.length >= 11 ? `https://wa.me/${digits}` : null
}

function ContactCell({ phone }: { phone: string | null | undefined }) {
  const wa = whatsappHref(phone)
  if (!phone) return <span className="text-slate-400">—</span>
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      {phone}
      {wa ? (
        <a href={wa} target="_blank" rel="noopener noreferrer" className="text-emerald-600 hover:text-emerald-700" aria-label="WhatsApp">
          <MessageCircle className="h-4 w-4" />
        </a>
      ) : null}
    </span>
  )
}

/** Müvekkil Kasa demoları: sitede açılan deneme abonelikleri (satın alan müşteride sipariş numarası değişir). */
function MkDemoList() {
  const [page, setPage] = useAdminPage()
  const memberships = useQuery({
    queryKey: ['admin', 'demo', 'mk'],
    queryFn: () => adminSaasMembershipsService.list(),
  })
  const customers = useQuery({
    queryKey: ['admin', 'demo', 'mk-customers'],
    queryFn: () => adminCustomersService.list(),
  })
  const phoneByEmail = useMemo(() => {
    const m = new Map<string, string | null>()
    for (const c of customers.data ?? []) m.set(c.email.toLowerCase(), c.phone)
    return m
  }, [customers.data])
  const rows = useMemo(
    () =>
      (memberships.data ?? [])
        .filter((m) => m.firstOrderNo === 'DEMO')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [memberships.data],
  )

  if (memberships.isLoading) return <LoadingState label="Demo talepleri yükleniyor…" />
  if (memberships.isError) return <EmptyState title="Yüklenemedi" description={getErrorMessage(memberships.error)} />
  if (!rows.length) return <EmptyState title="Demo talebi yok" description="Henüz Müvekkil Kasa demo talebi gelmemiş." />

  const converted = rows.filter((m) => m.lastOrderNo && m.lastOrderNo !== 'DEMO').length
  return (
    <Card>
      <CardBody className="p-3">
        <p className="mb-2 text-xs text-slate-500">
          Toplam {rows.length} demo · {converted} tanesi satın aldı
        </p>
        <Table>
          <THead>
            <TR>
              <TH>Ad soyad</TH>
              <TH>E-posta</TH>
              <TH>Telefon</TH>
              <TH>Büro</TH>
              <TH>Demo dönemi</TH>
              <TH>Durum</TH>
            </TR>
          </THead>
          <TBody>
            {pageSlice(rows, page).map((m) => {
              const bought = Boolean(m.lastOrderNo && m.lastOrderNo !== 'DEMO')
              const active = m.effectiveStatus === 'ACTIVE'
              return (
                <TR key={m.id}>
                  <TD className="font-medium">{m.customerName || '—'}</TD>
                  <TD>
                    <a href={`mailto:${m.customerEmail}`} className="hover:underline">
                      {m.customerEmail}
                    </a>
                  </TD>
                  <TD>
                    <ContactCell phone={phoneByEmail.get(m.customerEmail.toLowerCase())} />
                  </TD>
                  <TD className="max-w-[14rem] truncate text-xs text-slate-500">{m.tenantSlug || '—'}</TD>
                  <TD className="whitespace-nowrap text-xs">
                    {formatDateTime(m.licenseStartDate).slice(0, 10)} → {formatDateTime(m.licenseEndDate).slice(0, 10)}
                  </TD>
                  <TD>
                    {bought ? (
                      <Badge tone="success">Satın aldı</Badge>
                    ) : active ? (
                      <Badge tone="brand">Deniyor</Badge>
                    ) : (
                      <Badge tone="warning">Süresi doldu, almadı</Badge>
                    )}
                  </TD>
                </TR>
              )
            })}
          </TBody>
        </Table>
        <Pagination page={page} total={rows.length} onPageChange={setPage} />
      </CardBody>
    </Card>
  )
}

type StoredDemo = {
  id: string
  fullName: string
  email: string
  phone: string | null
  organization: string | null
  city: string | null
  createdAt: string
}

function StoredDemoList({ product, organizationLabel, note }: { product: string; organizationLabel: string; note: string }) {
  const [page, setPage] = useAdminPage()
  const query = useQuery({
    queryKey: ['admin', 'demo', product],
    queryFn: async () => {
      const res = await adminApi.get<{ data?: StoredDemo[] }>('/admin/demo-requests', { params: { product } })
      return res.data?.data ?? []
    },
  })
  const rows = query.data ?? []
  return (
    <div className="space-y-3">
      <p className="rounded-md border border-sky-200 bg-sky-50/60 px-3 py-2 text-xs text-sky-950">{note}</p>
      {query.isLoading ? <LoadingState label="Demo talepleri yükleniyor…" /> : null}
      {query.isError ? <EmptyState title="Yüklenemedi" description={getErrorMessage(query.error)} /> : null}
      {query.isSuccess && !rows.length ? (
        <EmptyState title="Henüz kayıt yok" description="Yeni gelen demo talepleri burada görünecek." />
      ) : null}
      {rows.length ? (
        <Card>
          <CardBody className="p-3">
            <Table>
              <THead>
                <TR>
                  <TH>Ad soyad</TH>
                  <TH>E-posta</TH>
                  <TH>Telefon</TH>
                  <TH>{organizationLabel}</TH>
                  <TH>İl / ilçe</TH>
                  <TH>Talep tarihi</TH>
                </TR>
              </THead>
              <TBody>
                {pageSlice(rows, page).map((r) => (
                  <TR key={r.id}>
                    <TD className="font-medium">{r.fullName}</TD>
                    <TD>
                      <a href={`mailto:${r.email}`} className="hover:underline">
                        {r.email}
                      </a>
                    </TD>
                    <TD>
                      <ContactCell phone={r.phone} />
                    </TD>
                    <TD>{r.organization || '—'}</TD>
                    <TD>{r.city || '—'}</TD>
                    <TD className="whitespace-nowrap text-xs">{formatDateTime(r.createdAt)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <Pagination page={page} total={rows.length} onPageChange={setPage} />
          </CardBody>
        </Card>
      ) : null}
    </div>
  )
}

export function AdminDemoRequestsPage() {
  const [tab, setTab] = useState<Tab>('bh')
  return (
    <div className="space-y-4">
      <PageHeader title="Demo Talepleri" description="Bütün ürünlerin deneme (demo) talepleri tek yerde." />
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Button key={t.id} size="sm" variant={tab === t.id ? 'primary' : 'secondary'} onClick={() => setTab(t.id)}>
            {t.label}
          </Button>
        ))}
      </div>
      {tab === 'bh' ? <AdminBhDemoRequestsPage embedded /> : null}
      {tab === 'mk' ? <MkDemoList /> : null}
      {tab === 'koopplus' ? (
        <StoredDemoList
          product="koopplus"
          organizationLabel="Kooperatif"
          note="KoopPlus demo talepleri bu listeye 29 Kasım 2026'dan itibaren kaydediliyor. Daha önceki talepler KoopPlus yönetim panelinde (Platform › Demo talepleri) duruyor."
        />
      ) : null}
      {tab === 'aktuerya' ? (
        <EmptyState
          title="Aktüerya satışa açılınca eklenecek"
          description="Aktüerya demo talepleri şu an Aktüerya programının kendi panelinde tutuluyor. Satışa açıldığında buraya bağlanacak."
        />
      ) : null}
    </div>
  )
}
