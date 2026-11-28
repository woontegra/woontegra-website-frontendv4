import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Mail, MessageCircle, Phone, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { getErrorMessage } from '@/api/client'
import {
  adminContactMessagesService,
  QUOTE_MESSAGE_PREFIX,
  type ContactMessage,
} from '@/services/adminContactMessagesService'
import { useToastStore } from '@/store/toastStore'
import { formatDateTime } from '@/utils/adminOrderUi'
import { Pagination, pageSlice, useAdminPage } from '@/components/ui/Pagination'

type Filter = 'all' | 'unread' | 'quote'

function isQuote(m: ContactMessage): boolean {
  return m.message.startsWith(QUOTE_MESSAGE_PREFIX)
}

function messageBody(m: ContactMessage): string {
  return isQuote(m) ? m.message.slice(QUOTE_MESSAGE_PREFIX.length).trim() : m.message
}

function whatsappHref(phone: string): string | null {
  let digits = phone.replace(/\D/g, '')
  if (digits.startsWith('0')) digits = `9${digits}`
  else if (digits.length === 10) digits = `90${digits}`
  return digits.length >= 11 ? `https://wa.me/${digits}` : null
}

export function AdminContactMessagesPage() {
  const toast = useToastStore((s) => s.show)
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState<Filter>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null)
  const [page, setPage] = useAdminPage()

  const query = useQuery({
    queryKey: ['admin', 'contact-messages', 'list'],
    queryFn: () => adminContactMessagesService.list(),
  })

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin', 'contact-messages'] })

  const readMutation = useMutation({
    mutationFn: (id: string) => adminContactMessagesService.markRead(id),
    onSuccess: refresh,
    onError: (err) => toast(getErrorMessage(err, 'İşaretlenemedi'), 'error'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminContactMessagesService.remove(id),
    onSuccess: async () => {
      toast('Mesaj silindi', 'success')
      setDeleteTarget(null)
      setOpenId(null)
      await refresh()
    },
    onError: (err) => toast(getErrorMessage(err, 'Silinemedi'), 'error'),
  })

  const all = query.data ?? []
  const unreadCount = all.filter((m) => !m.read).length
  const rows = useMemo(() => {
    if (filter === 'unread') return all.filter((m) => !m.read)
    if (filter === 'quote') return all.filter(isQuote)
    return all
  }, [all, filter])

  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkRunning, setBulkRunning] = useState(false)
  const toggleSelect = (id: string) =>
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const pageRows = pageSlice(rows, page)
  const pageAllSelected = pageRows.length > 0 && pageRows.every((m) => selected.has(m.id))
  const runBulkDelete = async () => {
    setBulkRunning(true)
    let ok = 0
    let failed = 0
    for (const id of selected) {
      try {
        await adminContactMessagesService.remove(id)
        ok += 1
      } catch {
        failed += 1
      }
    }
    setBulkRunning(false)
    setBulkOpen(false)
    setSelected(new Set())
    setOpenId(null)
    toast(failed ? `${ok} mesaj silindi, ${failed} mesaj silinemedi` : `${ok} mesaj silindi`, failed ? 'error' : 'success')
    await refresh()
  }

  const toggle = (m: ContactMessage) => {
    const next = openId === m.id ? null : m.id
    setOpenId(next)
    if (next && !m.read) readMutation.mutate(m.id)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mesajlar"
        description="İletişim formundan ve Teklif Al sayfasından gelen talepler. Açtığınız mesaj okundu olarak işaretlenir."
      />

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', `Tümü (${all.length})`],
            ['unread', `Okunmamış (${unreadCount})`],
            ['quote', `Teklif talepleri (${all.filter(isQuote).length})`],
          ] as const
        ).map(([key, label]) => (
          <Button key={key} size="sm" variant={filter === key ? 'primary' : 'secondary'} onClick={() => { setFilter(key); setPage(1) }}>
            {label}
          </Button>
        ))}
      </div>

      {pageRows.length ? (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={pageAllSelected}
              onChange={() =>
                setSelected((s) => {
                  const next = new Set(s)
                  if (pageAllSelected) pageRows.forEach((m) => next.delete(m.id))
                  else pageRows.forEach((m) => next.add(m.id))
                  return next
                })
              }
            />
            Bu sayfadakilerin hepsini seç
          </label>
          {selected.size > 0 ? (
            <>
              <Button size="sm" variant="danger" onClick={() => setBulkOpen(true)}>
                <Trash2 className="mr-1.5 h-4 w-4" />
                Seçilen {selected.size} mesajı sil
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
                Seçimi kaldır
              </Button>
            </>
          ) : null}
        </div>
      ) : null}

      {query.isLoading ? <LoadingState label="Mesajlar yükleniyor…" /> : null}
      {query.isError ? <EmptyState title="Mesajlar yüklenemedi" description={getErrorMessage(query.error)} /> : null}
      {query.data && rows.length === 0 ? <EmptyState title="Mesaj yok" description="Bu filtrede gösterilecek mesaj yok." /> : null}

      <div className="space-y-2">
        {pageRows.map((m) => {
          const open = openId === m.id
          const wa = m.phone ? whatsappHref(m.phone) : null
          return (
            <Card key={m.id} className={!m.read ? 'border-amber-200 bg-amber-50/40' : undefined}>
              <CardBody className="flex items-start p-0">
                <input
                  type="checkbox"
                  className="ml-4 mt-4 h-4 w-4 shrink-0"
                  checked={selected.has(m.id)}
                  onChange={() => toggleSelect(m.id)}
                  aria-label={`${m.name || 'Mesaj'} seç`}
                />
                <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => toggle(m)}
                  className="flex w-full flex-col gap-1 px-4 py-3 text-left sm:flex-row sm:items-center sm:gap-4"
                  aria-expanded={open}
                >
                  <span className="flex min-w-0 items-center gap-2 sm:w-56">
                    <span className="truncate font-semibold text-slate-900">{m.name || '—'}</span>
                    {isQuote(m) ? <Badge tone="brand">Teklif</Badge> : null}
                    {!m.read ? <Badge tone="warning">Yeni</Badge> : null}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-600">{messageBody(m).replace(/\s+/g, ' ')}</span>
                  <span className="shrink-0 text-xs text-slate-500">{formatDateTime(m.createdAt)}</span>
                </button>
                {open ? (
                  <div className="space-y-4 border-t border-slate-200 px-4 py-4">
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-800">{messageBody(m)}</p>
                    <dl className="grid gap-2 text-sm sm:grid-cols-3">
                      <div>
                        <dt className="text-xs text-slate-500">E-posta</dt>
                        <dd className="break-all font-medium text-slate-800">{m.email || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Telefon</dt>
                        <dd className="font-medium text-slate-800">{m.phone || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Şirket / büro</dt>
                        <dd className="font-medium text-slate-800">{m.company || '—'}</dd>
                      </div>
                    </dl>
                    <div className="flex flex-wrap gap-2">
                      {m.email ? (
                        <a href={`mailto:${m.email}`}>
                          <Button size="sm">
                            <Mail className="mr-1.5 h-4 w-4" />
                            E-posta ile yanıtla
                          </Button>
                        </a>
                      ) : null}
                      {wa ? (
                        <a href={wa} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" variant="secondary">
                            <MessageCircle className="mr-1.5 h-4 w-4" />
                            WhatsApp
                          </Button>
                        </a>
                      ) : null}
                      {m.phone ? (
                        <a href={`tel:${m.phone.replace(/\s/g, '')}`}>
                          <Button size="sm" variant="secondary">
                            <Phone className="mr-1.5 h-4 w-4" />
                            Ara
                          </Button>
                        </a>
                      ) : null}
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setDeleteTarget(m)}>
                        <Trash2 className="mr-1.5 h-4 w-4" />
                        Sil
                      </Button>
                    </div>
                  </div>
                ) : null}
                </div>
              </CardBody>
            </Card>
          )
        })}
      </div>

      {rows.length ? <Pagination page={page} total={rows.length} onPageChange={setPage} /> : null}

      <ConfirmDialog
        open={bulkOpen}
        title={`${selected.size} mesaj silinsin mi?`}
        description="Seçilen mesajlar kalıcı olarak silinecek. Bu işlem geri alınamaz."
        confirmLabel={bulkRunning ? 'Siliniyor…' : 'Hepsini sil'}
        tone="danger"
        loading={bulkRunning}
        onConfirm={() => void runBulkDelete()}
        onCancel={() => setBulkOpen(false)}
      />
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Mesaj silinsin mi?"
        description={`${deleteTarget?.name || 'Bu kişi'} tarafından gönderilen mesaj kalıcı olarak silinecek. Bu işlem geri alınamaz.`}
        confirmLabel="Sil"
        tone="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
