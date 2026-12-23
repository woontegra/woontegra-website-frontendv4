import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Eye, FileSpreadsheet, FileText, Plus, Save, Send, Trash2, Upload, Users } from 'lucide-react'
import { adminApi, getErrorMessage } from '@/api/client'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination, pageSlice, useAdminPage } from '@/components/ui/Pagination'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/Table'
import { cn } from '@/lib/cn'
import { adminCouponsService } from '@/services/adminCouponsService'
import { catalogMediaService } from '@/services/catalogMediaService'
import { pageContentService } from '@/services/pageContentService'
import { useToastStore } from '@/store/toastStore'
import { formatDateTime } from '@/utils/adminOrderUi'

/* ------------------------------------------------------------------ türler */

type Kind = 'marketing' | 'info' | 'survey'

const KIND_LABEL: Record<Kind, string> = {
  marketing: 'Kampanya / tanıtım',
  info: 'Bilgilendirme',
  survey: 'Anket',
}

type Template = {
  id: string
  name: string
  kind: Kind
  subject: string
  body: string
  ctaLabel: string
  ctaUrl: string
}

type Contact = {
  email: string
  name: string
  sources: string[]
  isCustomer: boolean
  isBuyer: boolean
  demoProducts: string[]
  consent: 'granted' | 'none' | 'revoked'
  firstSeenAt: string | null
}

type Audience = { id: string; label: string; total: number; consented: number }

type Campaign = {
  id: string
  kind: Kind
  subject: string
  audience: string
  onlyConsented: boolean
  couponCode: string | null
  status: string
  totalCount: number
  sentCount: number
  failedCount: number
  createdAt: string
  finishedAt: string | null
  openedCount?: number
  clickedCount?: number
  downloadedCount?: number
  listName?: string | null
}

type CampaignDoc = { label: string; url: string }

type CampaignReport = {
  campaign: Campaign
  totals: { total: number; sent: number; failed: number; opened: number; clicked: number; downloaded: number; unsubscribed: number }
  recipients: {
    email: string
    name: string | null
    organization: string | null
    status: string
    error: string | null
    sentAt: string | null
    openedAt: string | null
    openCount: number
    clickedAt: string | null
    clickCount: number
    downloadedAt: string | null
    downloadCount: number
    unsubscribed: boolean
  }[]
  links: { target: string; clicks: number; people: number }[]
  documents: { label: string; url: string; downloads: number; people: number }[]
}

const AUDIENCE_LABEL: Record<string, string> = {
  all: 'Herkes',
  consented: 'İzin verenler',
  customers: 'Üyeler',
  buyers: 'Satın alanlar',
  demo_all: 'Tüm demolar',
  demo_not_bought: 'Demo yapıp almayanlar',
  demo_bh: 'BH demosu',
  demo_mk: 'MK demosu',
  demo_koopplus: 'KoopPlus demosu',
}

/* -------------------------------------------------------- hazır şablonlar */

const TEMPLATES_KEY = 'emailTemplates'

const DEFAULT_TEMPLATES: Template[] = [
  {
    id: 'demo-indirim',
    name: 'Demo yapıp almayanlara indirim',
    kind: 'marketing',
    subject: '{{ad}}, size özel indirim kodunuz hazır',
    body:
      'Merhaba {{ad}},\n\nKısa süre önce programımızı denediniz. Kullanırken işinizi kolaylaştırdığını umuyoruz.\n\nKarar vermenizi kolaylaştırmak için size özel bir indirim kodu hazırladık. Aşağıdaki kodu ödeme sayfasında kullanabilirsiniz.\n\nSorunuz olursa bu e-postayı yanıtlamanız ya da **0532 317 17 55** numaralı WhatsApp hattımıza yazmanız yeterli.\n\nWoontegra',
    ctaLabel: 'Hemen satın al',
    ctaUrl: 'https://woontegra.com/yazilimlar',
  },
  {
    id: 'yeni-ozellik',
    name: 'Yeni özellik duyurusu',
    kind: 'marketing',
    subject: 'Yeni: programınıza eklenen özellikler',
    body:
      'Merhaba {{ad}},\n\nProgramımıza yeni özellikler ekledik:\n\n- Birinci yenilik\n- İkinci yenilik\n- Üçüncü yenilik\n\nGüncelleme otomatik yapıldı, ayrıca bir şey yapmanız gerekmiyor.\n\nWoontegra',
    ctaLabel: 'Ayrıntıları gör',
    ctaUrl: 'https://woontegra.com',
  },
  {
    id: 'ozel-gun',
    name: 'Özel gün / dönem kampanyası',
    kind: 'marketing',
    subject: 'Yıl sonuna özel indirim',
    body:
      'Merhaba {{ad}},\n\nYıl sonuna özel, tüm yazılımlarımızda geçerli bir indirim başlattık. Kampanya sınırlı süre geçerlidir.\n\nAşağıdaki kodu ödeme sayfasında kupon alanına yazmanız yeterli.\n\nWoontegra',
    ctaLabel: 'Yazılımları incele',
    ctaUrl: 'https://woontegra.com/yazilimlar',
  },
  {
    id: 'anket',
    name: 'Memnuniyet anketi',
    kind: 'survey',
    subject: '2 dakikanızı ayırır mısınız?',
    body:
      'Merhaba {{ad}},\n\nProgramlarımızı sizin için daha iyi hale getirmek istiyoruz. Görüşlerinizi öğrenmek için kısa bir anket hazırladık, cevaplamak 2 dakikanızı alır.\n\nTeşekkür ederiz.\n\nWoontegra',
    ctaLabel: 'Ankete katıl',
    ctaUrl: 'https://forms.gle/',
  },
  {
    id: 'bilgilendirme',
    name: 'Hizmet bilgilendirmesi',
    kind: 'info',
    subject: 'Hesabınızla ilgili bilgilendirme',
    body:
      'Merhaba {{ad}},\n\nHesabınız ve kullandığınız hizmet hakkında sizi bilgilendirmek istedik.\n\nBuraya bilgilendirme metnini yazın.\n\nWoontegra',
    ctaLabel: '',
    ctaUrl: '',
  },
]

function normalizeTemplates(raw: unknown): Template[] {
  const list = (raw as { templates?: unknown })?.templates
  if (!Array.isArray(list) || !list.length) return DEFAULT_TEMPLATES
  return list
    .map((t) => t as Partial<Template>)
    .filter((t) => t && t.id && t.name)
    .map((t) => ({
      id: String(t.id),
      name: String(t.name),
      kind: (['marketing', 'info', 'survey'].includes(String(t.kind)) ? t.kind : 'marketing') as Kind,
      subject: String(t.subject ?? ''),
      body: String(t.body ?? ''),
      ctaLabel: String(t.ctaLabel ?? ''),
      ctaUrl: String(t.ctaUrl ?? ''),
    }))
}

function useTemplates() {
  return useQuery({
    queryKey: ['admin', 'email', 'templates'],
    queryFn: async () => normalizeTemplates(await pageContentService.getRawByKey(TEMPLATES_KEY)),
  })
}

/* ------------------------------------------------------------- ortak alan */

const fieldClass =
  'w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label className="block space-y-1">
      <span className="block text-sm font-medium text-slate-700">{label}</span>
      {hint ? <span className="block text-xs text-slate-500">{hint}</span> : null}
      {children}
    </label>
  )
}

const WRITING_HELP =
  'Paragrafları boş satırla ayırın. Kalın yazı için **yazı**, madde için satır başına "- " yazın. {{ad}} alıcının adıyla, {{kurum}} listedeki kurum adıyla değişir.'

/* ------------------------------------------------------------- sayfa */

type Tab = 'campaigns' | 'new' | 'templates' | 'lists' | 'contacts'

export function AdminEmailCampaignsPage() {
  const [tab, setTab] = useState<Tab>('campaigns')
  const [startFrom, setStartFrom] = useState<Template | null>(null)
  const [reportId, setReportId] = useState<string | null>(null)
  return (
    <div className="space-y-4">
      <PageHeader
        title="E-posta Kampanyaları"
        description="İndirim, tanıtım, bilgilendirme ve anket e-postaları. Her e-postada abonelikten çık bağlantısı bulunur."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setStartFrom(null)
              setTab('new')
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Yeni kampanya
          </Button>
        }
      />
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['campaigns', 'Gönderilenler'],
            ['new', 'Yeni kampanya'],
            ['templates', 'Hazır şablonlar'],
            ['lists', 'Listelerim'],
            ['contacts', 'Alıcılar'],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            size="sm"
            variant={tab === id ? 'primary' : 'secondary'}
            onClick={() => {
              setReportId(null)
              setTab(id)
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      {tab === 'campaigns' && reportId ? <CampaignReportView id={reportId} onBack={() => setReportId(null)} /> : null}
      {tab === 'campaigns' && !reportId ? <CampaignList onOpenReport={setReportId} /> : null}
      {tab === 'new' ? <Composer key={startFrom?.id ?? 'blank'} initial={startFrom} onSent={() => setTab('campaigns')} /> : null}
      {tab === 'templates' ? (
        <TemplatesEditor
          onUse={(t) => {
            setStartFrom(t)
            setTab('new')
          }}
        />
      ) : null}
      {tab === 'lists' ? <EmailLists /> : null}
      {tab === 'contacts' ? <ContactList /> : null}
    </div>
  )
}

/* ------------------------------------------------------------ gönderilenler */

const STATUS_META: Record<string, { label: string; tone: 'success' | 'warning' | 'default' | 'brand' | 'danger' }> = {
  sending: { label: 'Gönderiliyor', tone: 'brand' },
  sent: { label: 'Tamamlandı', tone: 'success' },
  cancelled: { label: 'Durduruldu', tone: 'default' },
}

function rate(part: number | undefined, whole: number): string {
  if (!whole || !part) return ''
  return ` (%${Math.round((part / whole) * 100)})`
}

function CampaignList({ onOpenReport }: { onOpenReport: (id: string) => void }) {
  const queryClient = useQueryClient()
  const toast = useToastStore((s) => s.show)
  const query = useQuery({
    queryKey: ['admin', 'email', 'campaigns'],
    queryFn: async () => {
      const res = await adminApi.get<{ data?: Campaign[] }>('/admin/email/campaigns')
      return res.data?.data ?? []
    },
    refetchInterval: (q) => ((q.state.data ?? []).some((c) => c.status === 'sending') ? 5000 : false),
  })
  const cancel = useMutation({
    mutationFn: (id: string) => adminApi.post(`/admin/email/campaigns/${encodeURIComponent(id)}/cancel`),
    onSuccess: async () => {
      toast('Gönderim durduruldu', 'success')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'email', 'campaigns'] })
    },
    onError: (err) => toast(getErrorMessage(err), 'error'),
  })
  if (query.isLoading) return <LoadingState label="Kampanyalar yükleniyor…" />
  if (query.isError) return <EmptyState title="Yüklenemedi" description={getErrorMessage(query.error)} />
  const rows = query.data ?? []
  if (!rows.length) return <EmptyState title="Henüz kampanya gönderilmedi" description="Yeni kampanya ile ilk e-postanızı gönderin." />
  return (
    <Card>
      <CardBody className="p-3">
        <Table>
          <THead>
            <TR>
              <TH>Konu</TH>
              <TH>Tür</TH>
              <TH>Kime</TH>
              <TH>Kupon</TH>
              <TH>Gönderilen</TH>
              <TH>Açan</TH>
              <TH>Tıklayan</TH>
              <TH>Durum</TH>
              <TH>Tarih</TH>
              <TH> </TH>
            </TR>
          </THead>
          <TBody>
            {rows.map((c) => {
              const st = STATUS_META[c.status] ?? { label: c.status, tone: 'default' as const }
              return (
                <TR key={c.id}>
                  <TD className="max-w-[18rem] truncate font-medium">{c.subject}</TD>
                  <TD className="text-xs">{KIND_LABEL[c.kind] ?? c.kind}</TD>
                  <TD className="text-xs">{c.listName ? `Listem: ${c.listName}` : (AUDIENCE_LABEL[c.audience] ?? c.audience)}</TD>
                  <TD className="font-mono text-xs">{c.couponCode || '—'}</TD>
                  <TD className="whitespace-nowrap text-xs">
                    {c.sentCount} / {c.totalCount}
                    {c.failedCount ? <span className="ml-1 text-red-600">({c.failedCount} hata)</span> : null}
                  </TD>
                  <TD className="whitespace-nowrap text-xs">
                    {c.openedCount ?? 0}
                    <span className="text-slate-400">{rate(c.openedCount, c.sentCount)}</span>
                  </TD>
                  <TD className="whitespace-nowrap text-xs">
                    {c.clickedCount ?? 0}
                    <span className="text-slate-400">{rate(c.clickedCount, c.sentCount)}</span>
                  </TD>
                  <TD>
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </TD>
                  <TD className="whitespace-nowrap text-xs">{formatDateTime(c.createdAt)}</TD>
                  <TD className="whitespace-nowrap">
                    <Button size="sm" variant="secondary" onClick={() => onOpenReport(c.id)}>
                      Rapor
                    </Button>
                    {c.status === 'sending' ? (
                      <Button size="sm" variant="ghost" onClick={() => cancel.mutate(c.id)}>
                        Durdur
                      </Button>
                    ) : null}
                  </TD>
                </TR>
              )
            })}
          </TBody>
        </Table>
        <p className="mt-2 text-xs text-slate-500">
          E-postalar spam klasörüne düşmesin diye dakikada yaklaşık 15 tane gönderilir. Bu sayfa gönderim sürerken kendini yeniler.
        </p>
      </CardBody>
    </Card>
  )
}

/* ------------------------------------------------------------ kampanya yaz */

function useContacts() {
  return useQuery({
    queryKey: ['admin', 'email', 'contacts'],
    queryFn: async () => {
      const res = await adminApi.get<{ data?: { contacts: Contact[]; audiences: Audience[] } }>('/admin/email/contacts', {
        timeout: 60_000,
      })
      return res.data?.data ?? { contacts: [], audiences: [] }
    },
    staleTime: 60_000,
  })
}

function Composer({ initial, onSent }: { initial: Template | null; onSent: () => void }) {
  const toast = useToastStore((s) => s.show)
  const queryClient = useQueryClient()
  const templates = useTemplates()
  const contacts = useContacts()
  const coupons = useQuery({ queryKey: ['admin', 'coupons', false], queryFn: () => adminCouponsService.list(false) })

  const [kind, setKind] = useState<Kind>(initial?.kind ?? 'marketing')
  const [subject, setSubject] = useState(initial?.subject ?? '')
  const [body, setBody] = useState(initial?.body ?? '')
  const [ctaLabel, setCtaLabel] = useState(initial?.ctaLabel ?? '')
  const [ctaUrl, setCtaUrl] = useState(initial?.ctaUrl ?? '')
  const [couponCode, setCouponCode] = useState('')
  const [documents, setDocuments] = useState<CampaignDoc[]>([])
  const [audience, setAudience] = useState('demo_not_bought')
  const [onlyConsented, setOnlyConsented] = useState(true)
  const [testTo, setTestTo] = useState('info@woontegra.com')
  const [previewHtml, setPreviewHtml] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const applyTemplate = (t: Template) => {
    setKind(t.kind)
    setSubject(t.subject)
    setBody(t.body)
    setCtaLabel(t.ctaLabel)
    setCtaUrl(t.ctaUrl)
  }

  const payload = {
    kind,
    subject,
    body,
    couponCode,
    ctaLabel,
    ctaUrl,
    audience,
    onlyConsented,
    documents: documents.filter((d) => d.url.trim()),
  }
  const aud = contacts.data?.audiences.find((a) => a.id === audience)
  const count = aud ? (onlyConsented ? aud.consented : aud.total) : 0
  const noConsent = aud ? aud.total - aud.consented : 0

  const preview = async () => {
    try {
      const res = await adminApi.post<{ data?: { html: string } }>('/admin/email/preview', payload)
      setPreviewHtml(res.data?.data?.html ?? null)
    } catch (err) {
      toast(getErrorMessage(err, 'Önizleme oluşturulamadı'), 'error')
    }
  }
  const sendTest = async () => {
    setBusy(true)
    try {
      await adminApi.post('/admin/email/test', { ...payload, to: testTo })
      toast(`Test e-postası ${testTo} adresine gönderildi`, 'success')
    } catch (err) {
      toast(getErrorMessage(err, 'Test e-postası gönderilemedi'), 'error')
    } finally {
      setBusy(false)
    }
  }
  const send = async () => {
    setBusy(true)
    try {
      await adminApi.post('/admin/email/campaigns', payload, { timeout: 120_000 })
      toast('Kampanya başladı, e-postalar sırayla gönderiliyor', 'success')
      setConfirmOpen(false)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'email', 'campaigns'] })
      onSent()
    } catch (err) {
      toast(getErrorMessage(err, 'Kampanya başlatılamadı'), 'error')
    } finally {
      setBusy(false)
    }
  }

  const canSend = subject.trim() && body.trim() && count > 0

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card>
        <CardBody className="space-y-3 p-4">
          <Field label="Hazır şablondan başla">
            <select
              className={cn(fieldClass, 'h-9 py-0')}
              defaultValue=""
              onChange={(e) => {
                const t = (templates.data ?? []).find((x) => x.id === e.target.value)
                if (t) applyTemplate(t)
              }}
            >
              <option value="">Şablon seçin…</option>
              {(templates.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="E-posta türü">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
                <Button key={k} size="sm" variant={kind === k ? 'primary' : 'secondary'} onClick={() => setKind(k)} type="button">
                  {KIND_LABEL[k]}
                </Button>
              ))}
            </div>
          </Field>
          <Field label="Konu">
            <input className={cn(fieldClass, 'h-9 py-0')} value={subject} onChange={(e) => setSubject(e.target.value)} />
          </Field>
          <Field label="Metin" hint={WRITING_HELP}>
            <textarea className={cn(fieldClass, 'leading-relaxed')} rows={12} value={body} onChange={(e) => setBody(e.target.value)} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Düğme yazısı" hint="Boş bırakırsanız düğme olmaz.">
              <input className={cn(fieldClass, 'h-9 py-0')} value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} />
            </Field>
            <Field label="Düğme bağlantısı" hint={kind === 'survey' ? 'Google Forms anket bağlantısı' : 'https://… ile başlamalı'}>
              <input className={cn(fieldClass, 'h-9 py-0')} value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} />
            </Field>
          </div>
          {kind === 'marketing' ? (
            <Field label="İndirim kuponu (isteğe bağlı)" hint="Kupon Kodları sayfasındaki aktif kuponlar. Seçerseniz e-postada kod kutusu çıkar.">
              <select className={cn(fieldClass, 'h-9 py-0')} value={couponCode} onChange={(e) => setCouponCode(e.target.value)}>
                <option value="">Kupon yok</option>
                {(coupons.data ?? [])
                  .filter((c) => c.isActive && !c.archivedAt)
                  .map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.code} · {c.name}
                    </option>
                  ))}
              </select>
            </Field>
          ) : null}
          <DocumentsField value={documents} onChange={setDocuments} />
        </CardBody>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardBody className="space-y-3 p-4">
            <Field label="Kime gönderilecek">
              <select className={cn(fieldClass, 'h-9 py-0')} value={audience} onChange={(e) => setAudience(e.target.value)}>
                {(contacts.data?.audiences ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label} ({a.total} kişi, {a.consented} izinli)
                  </option>
                ))}
              </select>
            </Field>
            {contacts.isLoading ? <p className="text-xs text-slate-500">Alıcı listesi hazırlanıyor…</p> : null}
            <label className="flex items-start gap-2 text-sm text-slate-700">
              <input type="checkbox" className="mt-0.5 h-4 w-4" checked={onlyConsented} onChange={(e) => setOnlyConsented(e.target.checked)} />
              <span>Sadece kampanya izni verenlere gönder</span>
            </label>
            {!onlyConsented && kind === 'marketing' && noConsent > 0 ? (
              <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Bu gruptaki {noConsent} kişinin kampanya e-postası izni yok. İzinsiz kampanya e-postası 6563 sayılı Kanun'a göre
                idari para cezası riski taşır. Karar sizin.
              </p>
            ) : null}
            <p className="text-sm">
              <strong>{count}</strong> kişiye gidecek. Abonelikten çıkanlara hiçbir zaman gönderilmez.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-3 p-4">
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[14rem] flex-1">
                <Field label="Test e-postası">
                  <input className={cn(fieldClass, 'h-9 py-0')} value={testTo} onChange={(e) => setTestTo(e.target.value)} />
                </Field>
              </div>
              <Button variant="secondary" size="sm" onClick={() => void sendTest()} disabled={busy || !subject || !body}>
                Test gönder
              </Button>
              <Button variant="secondary" size="sm" onClick={() => void preview()} disabled={!subject || !body}>
                <Eye className="mr-1.5 h-4 w-4" />
                Önizle
              </Button>
            </div>
            <Button className="w-full" onClick={() => setConfirmOpen(true)} disabled={!canSend || busy}>
              <Send className="mr-1.5 h-4 w-4" />
              {count} kişiye gönder
            </Button>
          </CardBody>
        </Card>

        {previewHtml ? (
          <Card>
            <CardBody className="p-0">
              <iframe title="E-posta önizleme" srcDoc={previewHtml} className="h-[640px] w-full rounded-xl" />
            </CardBody>
          </Card>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={`${count} kişiye gönderilsin mi?`}
        description={
          <>
            “{subject}” konulu e-posta <strong>{aud?.label}</strong> grubuna gönderilecek. Gönderim başladıktan sonra
            “Gönderilenler” sekmesinden durdurabilirsiniz.
          </>
        }
        confirmLabel={busy ? 'Başlatılıyor…' : 'Gönder'}
        loading={busy}
        onConfirm={() => void send()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}

/* ------------------------------------------------------ e-postadaki dokümanlar */

function DocumentsField({ value, onChange }: { value: CampaignDoc[]; onChange: (v: CampaignDoc[]) => void }) {
  const toast = useToastStore((s) => s.show)
  const [uploading, setUploading] = useState(false)
  const upload = async (file: File) => {
    setUploading(true)
    try {
      const row = await catalogMediaService.upload(file, 'email')
      const url = row.publicUrl || row.url
      onChange([...value, { label: file.name.replace(/\.[a-z0-9]+$/i, ''), url }])
      toast('Doküman yüklendi', 'success')
    } catch (err) {
      toast(getErrorMessage(err, 'Doküman yüklenemedi'), 'error')
    } finally {
      setUploading(false)
    }
  }
  return (
    <Field
      label="İndirilecek dokümanlar (isteğe bağlı)"
      hint="Anlaşma, teklif, broşür gibi PDF'ler. Kimin indirdiğini raporda görürsünüz. En fazla 5 doküman."
    >
      <div className="space-y-2">
        {value.map((d, i) => (
          <div key={i} className="flex items-center gap-2">
            <FileText className="h-4 w-4 shrink-0 text-red-600" />
            <input
              className={cn(fieldClass, 'h-9 flex-1 py-0')}
              value={d.label}
              placeholder="Görünecek ad, ör. Bayilik Anlaşması"
              onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
            />
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange(value.filter((_, j) => j !== i))}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        {value.length < 5 ? (
          <label
            className={cn(
              'flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50',
              uploading && 'pointer-events-none opacity-60',
            )}
          >
            <Upload className="h-4 w-4" />
            {uploading ? 'Yükleniyor…' : 'PDF yükle'}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) void upload(f)
              }}
            />
          </label>
        ) : null}
      </div>
    </Field>
  )
}

/* ------------------------------------------------------------ kampanya raporu */

function Stat({ label, value, total, tone }: { label: string; value: number; total: number; tone: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-slate-900">{value}</div>
      <div className="mt-2 h-1.5 overflow-hidden rounded bg-slate-100">
        <div className={cn('h-full rounded', tone)} style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1 text-xs text-slate-500">%{pct}</div>
    </div>
  )
}

function Mark({ at, count }: { at: string | null; count?: number }) {
  if (!at) return <span className="text-slate-300">—</span>
  return (
    <span className="text-xs text-green-700" title={formatDateTime(at)}>
      ✓ {formatDateTime(at)}
      {count && count > 1 ? <span className="text-slate-400"> · {count} kez</span> : null}
    </span>
  )
}

const REPORT_FILTERS = [
  ['all', 'Hepsi'],
  ['opened', 'Açanlar'],
  ['not_opened', 'Açmayanlar'],
  ['clicked', 'Tıklayanlar'],
  ['downloaded', 'İndirenler'],
  ['failed', 'Gönderilemeyenler'],
] as const

function CampaignReportView({ id, onBack }: { id: string; onBack: () => void }) {
  const [filter, setFilter] = useState<(typeof REPORT_FILTERS)[number][0]>('all')
  const [q, setQ] = useState('')
  const query = useQuery({
    queryKey: ['admin', 'email', 'report', id],
    queryFn: async () => {
      const res = await adminApi.get<{ data?: CampaignReport }>(`/admin/email/campaigns/${encodeURIComponent(id)}/report`)
      return res.data?.data ?? null
    },
    refetchInterval: 30_000,
  })
  const rows = useMemo(() => {
    const all = query.data?.recipients ?? []
    const needle = q.trim().toLocaleLowerCase('tr')
    return all.filter((r) => {
      if (filter === 'opened' && !r.openedAt) return false
      if (filter === 'not_opened' && (r.openedAt || r.status !== 'sent')) return false
      if (filter === 'clicked' && !r.clickedAt) return false
      if (filter === 'downloaded' && !r.downloadedAt) return false
      if (filter === 'failed' && r.status !== 'failed') return false
      if (needle && !`${r.email} ${r.name ?? ''}`.toLocaleLowerCase('tr').includes(needle)) return false
      return true
    })
  }, [query.data, filter, q])
  const [page, setPage] = useAdminPage()

  if (query.isLoading) return <LoadingState label="Rapor hazırlanıyor…" />
  if (query.isError || !query.data) return <EmptyState title="Rapor yüklenemedi" description={getErrorMessage(query.error)} />
  const { campaign, totals, links, documents } = query.data
  const sent = totals.sent || 0

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="secondary" onClick={onBack}>
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Kampanyalar
        </Button>
        <div className="min-w-0">
          <div className="truncate font-semibold text-slate-900">{campaign.subject}</div>
          <div className="text-xs text-slate-500">
            {formatDateTime(campaign.createdAt)} ·{' '}
            {campaign.listName ? `Listem: ${campaign.listName}` : (AUDIENCE_LABEL[campaign.audience] ?? campaign.audience)} · {totals.total} alıcı
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Stat label="Gönderilen" value={totals.sent} total={totals.total} tone="bg-slate-500" />
        <Stat label="Açan" value={totals.opened} total={sent} tone="bg-green-600" />
        <Stat label="Tıklayan" value={totals.clicked} total={sent} tone="bg-blue-600" />
        <Stat label="Doküman indiren" value={totals.downloaded} total={sent} tone="bg-amber-500" />
        <Stat label="Abonelikten çıkan" value={totals.unsubscribed} total={sent} tone="bg-slate-400" />
        <Stat label="Gönderilemeyen" value={totals.failed} total={totals.total} tone="bg-red-500" />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardBody className="space-y-3 p-3">
            <div className="flex flex-wrap items-center gap-2">
              {REPORT_FILTERS.map(([fid, label]) => (
                <Button key={fid} size="sm" variant={filter === fid ? 'primary' : 'secondary'} onClick={() => setFilter(fid)}>
                  {label}
                </Button>
              ))}
              <input
                className={cn(fieldClass, 'ml-auto h-8 w-56 py-0')}
                placeholder="E-posta veya ad ara"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <Table>
              <THead>
                <TR>
                  <TH>Alıcı</TH>
                  <TH>Açtı</TH>
                  <TH>Tıkladı</TH>
                  <TH>İndirdi</TH>
                </TR>
              </THead>
              <TBody>
                {pageSlice(rows, page).map((r) => (
                  <TR key={r.email}>
                    <TD>
                      <div className="text-sm font-medium">{r.name || r.organization || r.email}</div>
                      {r.name || r.organization ? (
                        <div className="text-xs text-slate-500">
                          {[r.name ? r.organization : null, r.email].filter(Boolean).join(' · ')}
                        </div>
                      ) : null}
                      {r.status === 'failed' ? <div className="text-xs text-red-600">Gönderilemedi{r.error ? `: ${r.error}` : ''}</div> : null}
                      {r.status === 'pending' || r.status === 'sending' ? <div className="text-xs text-slate-500">Sırada</div> : null}
                      {r.status === 'skipped' ? <div className="text-xs text-slate-500">Atlandı</div> : null}
                      {r.unsubscribed ? <div className="text-xs text-amber-700">Abonelikten çıktı</div> : null}
                    </TD>
                    <TD>
                      <Mark at={r.openedAt} count={r.openCount} />
                    </TD>
                    <TD>
                      <Mark at={r.clickedAt} count={r.clickCount} />
                    </TD>
                    <TD>
                      <Mark at={r.downloadedAt} count={r.downloadCount} />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            {!rows.length ? <p className="py-6 text-center text-sm text-slate-500">Bu filtrede kimse yok.</p> : null}
            <Pagination page={page} total={rows.length} onPageChange={setPage} />
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardBody className="space-y-2 p-4">
              <div className="text-sm font-semibold text-slate-900">Dokümanlar</div>
              {documents.length ? (
                documents.map((d) => (
                  <div key={d.label} className="flex items-center justify-between gap-2 text-sm">
                    <a href={d.url} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-2 text-slate-700 hover:underline">
                      <FileText className="h-4 w-4 shrink-0 text-red-600" />
                      <span className="truncate">{d.label}</span>
                    </a>
                    <span className="whitespace-nowrap text-xs text-slate-500">
                      {d.people} kişi · {d.downloads} indirme
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">Bu e-postada doküman yoktu.</p>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardBody className="space-y-2 p-4">
              <div className="text-sm font-semibold text-slate-900">Tıklanan bağlantılar</div>
              {links.length ? (
                links.map((l) => (
                  <div key={l.target} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate text-slate-700" title={l.target}>
                      {l.target.replace(/^https?:\/\//, '')}
                    </span>
                    <span className="whitespace-nowrap text-xs text-slate-500">
                      {l.people} kişi · {l.clicks} tık
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">Henüz tıklama yok.</p>
              )}
            </CardBody>
          </Card>
          <p className="text-xs leading-relaxed text-slate-500">
            Açılma bilgisi yaklaşıktır: bazı e-posta programları (ör. Apple Mail) resimleri kendiliğinden yükler, bazıları hiç
            yüklemez. Tıklama ve doküman indirme kesindir. Rapor 30 saniyede bir yenilenir.
          </p>
        </div>
      </div>
    </div>
  )
}

/* --------------------------------------------------- Excel / CSV okuma */

type ImportRow = { email: string; name: string; organization: string; city: string }

/** .xlsx dosyası bir zip arşividir: ek kütüphane olmadan tarayıcının açıcısıyla okunur. */
async function unzipEntries(buf: ArrayBuffer, wanted: (name: string) => boolean): Promise<Map<string, string>> {
  const view = new DataView(buf)
  const bytes = new Uint8Array(buf)
  let eocd = -1
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error('Dosya okunamadı (geçerli bir Excel dosyası değil).')
  const count = view.getUint16(eocd + 10, true)
  let p = view.getUint32(eocd + 16, true)
  const out = new Map<string, string>()
  const dec = new TextDecoder('utf-8')
  for (let k = 0; k < count; k += 1) {
    if (view.getUint32(p, true) !== 0x02014b50) break
    const method = view.getUint16(p + 10, true)
    const compSize = view.getUint32(p + 20, true)
    const nameLen = view.getUint16(p + 28, true)
    const extraLen = view.getUint16(p + 30, true)
    const commentLen = view.getUint16(p + 32, true)
    const local = view.getUint32(p + 42, true)
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen))
    p += 46 + nameLen + extraLen + commentLen
    if (!wanted(name)) continue
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
    const data = bytes.subarray(start, start + compSize)
    if (method === 0) {
      out.set(name, dec.decode(data))
    } else if (method === 8) {
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
      out.set(name, await new Response(stream).text())
    }
  }
  return out
}

function colIndex(ref: string): number {
  const letters = (ref.match(/^[A-Z]+/i)?.[0] ?? 'A').toUpperCase()
  let n = 0
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

async function readXlsx(file: File): Promise<string[][]> {
  const entries = await unzipEntries(await file.arrayBuffer(), (n) => n === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet\d+\.xml$/.test(n))
  const sheetName = [...entries.keys()]
    .filter((n) => n.startsWith('xl/worksheets/'))
    .sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0]))[0]
  if (!sheetName) throw new Error('Excel dosyasında sayfa bulunamadı.')
  const parser = new DOMParser()
  const shared: string[] = []
  const ss = entries.get('xl/sharedStrings.xml')
  if (ss) {
    const doc = parser.parseFromString(ss, 'application/xml')
    for (const si of Array.from(doc.getElementsByTagName('si'))) {
      shared.push(Array.from(si.getElementsByTagName('t')).map((t) => t.textContent ?? '').join(''))
    }
  }
  const doc = parser.parseFromString(entries.get(sheetName) ?? '', 'application/xml')
  const rows: string[][] = []
  for (const row of Array.from(doc.getElementsByTagName('row'))) {
    const cells: string[] = []
    let next = 0
    for (const c of Array.from(row.getElementsByTagName('c'))) {
      const ref = c.getAttribute('r')
      const idx = ref ? colIndex(ref) : next
      next = idx + 1
      const t = c.getAttribute('t')
      let v = ''
      if (t === 's') v = shared[Number(c.getElementsByTagName('v')[0]?.textContent ?? -1)] ?? ''
      else if (t === 'inlineStr') v = Array.from(c.getElementsByTagName('t')).map((x) => x.textContent ?? '').join('')
      else v = c.getElementsByTagName('v')[0]?.textContent ?? ''
      cells[idx] = v.trim()
    }
    rows.push(Array.from(cells, (x) => x ?? ''))
  }
  return rows
}

async function readCsv(file: File): Promise<string[][]> {
  const buf = await file.arrayBuffer()
  let text = new TextDecoder('utf-8').decode(buf)
  if (text.includes('\uFFFD')) text = new TextDecoder('windows-1254').decode(buf)
  text = text.replace(/^\uFEFF/, '')
  const firstLine = text.split(/\r?\n/)[0] ?? ''
  const delim = [';', '\t', ','].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0]
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"'
        i += 1
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === delim) {
      row.push(cell.trim())
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1
      row.push(cell.trim())
      rows.push(row)
      row = []
      cell = ''
    } else cell += ch
  }
  if (cell || row.length) {
    row.push(cell.trim())
    rows.push(row)
  }
  return rows
}

const HEADER_KEYS: Record<keyof ImportRow, string[]> = {
  email: ['eposta', 'email', 'mail', 'emailadresi', 'epostaadresi', 'mailadresi'],
  name: ['ad', 'adsoyad', 'adisoyadi', 'isim', 'isimsoyisim', 'yetkili', 'name', 'kisi', 'ilgilikisi'],
  organization: ['kurum', 'kurumadi', 'firma', 'firmaadi', 'sirket', 'unvan', 'baro', 'oda', 'kooperatif', 'organization', 'company'],
  city: ['il', 'sehir', 'city', 'ilce'],
}

function normHeader(v: string): string {
  return v
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]/g, '')
}

const LOOKS_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Başlık satırından sütunları bulur; başlık yoksa e-posta içeren sütunu kullanır. */
function rowsToImport(table: string[][]): ImportRow[] {
  const rows = table.filter((r) => r.some((c) => c))
  if (!rows.length) return []
  const head = rows[0].map(normHeader)
  const find = (key: keyof ImportRow) => head.findIndex((h) => HEADER_KEYS[key].includes(h))
  let cols = { email: find('email'), name: find('name'), organization: find('organization'), city: find('city') }
  let body = rows.slice(1)
  if (cols.email < 0) {
    const sample = rows.slice(0, 20)
    const width = Math.max(...sample.map((r) => r.length))
    let best = -1
    let bestHits = 0
    for (let c = 0; c < width; c += 1) {
      const hits = sample.filter((r) => LOOKS_EMAIL.test((r[c] ?? '').trim())).length
      if (hits > bestHits) {
        best = c
        bestHits = hits
      }
    }
    if (best < 0) return []
    const hasHeader = !LOOKS_EMAIL.test((rows[0][best] ?? '').trim())
    body = hasHeader ? rows.slice(1) : rows
    if (!hasHeader) cols = { email: best, name: -1, organization: -1, city: -1 }
    else cols = { ...cols, email: best }
  }
  const at = (r: string[], i: number) => (i >= 0 ? (r[i] ?? '').trim() : '')
  return body
    .map((r) => ({ email: at(r, cols.email).toLowerCase(), name: at(r, cols.name), organization: at(r, cols.organization), city: at(r, cols.city) }))
    .filter((r) => r.email)
}

async function readSpreadsheet(file: File): Promise<ImportRow[]> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.xls')) throw new Error('Eski .xls biçimi okunamıyor. Excel\'de "Farklı kaydet → .xlsx" yapıp tekrar yükleyin.')
  const table = name.endsWith('.xlsx') ? await readXlsx(file) : await readCsv(file)
  return rowsToImport(table)
}

/* --------------------------------------------------------- kendi listelerim */

type EmailListRow = { id: string; name: string; description: string | null; createdAt: string; total: number; consented: number; revoked: number }
type ListMember = { id: string; email: string; name: string | null; organization: string | null; city: string | null; createdAt: string; consent: string | null }

function EmailLists() {
  const queryClient = useQueryClient()
  const toast = useToastStore((s) => s.show)
  const [openId, setOpenId] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const lists = useQuery({
    queryKey: ['admin', 'email', 'lists'],
    queryFn: async () => (await adminApi.get<{ data?: EmailListRow[] }>('/admin/email/lists')).data?.data ?? [],
  })
  const create = useMutation({
    mutationFn: async (name: string) => (await adminApi.post<{ data?: { id: string } }>('/admin/email/lists', { name })).data?.data,
    onSuccess: async (d) => {
      setNewName('')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'email', 'lists'] })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'email', 'contacts'] })
      if (d?.id) setOpenId(d.id)
    },
    onError: (err) => toast(getErrorMessage(err), 'error'),
  })
  const rows = lists.data ?? []
  const open = rows.find((l) => l.id === openId) ?? null

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[20rem_minmax(0,1fr)]">
      <Card>
        <CardBody className="space-y-3 p-3">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (newName.trim()) create.mutate(newName.trim())
            }}
          >
            <input
              className={cn(fieldClass, 'h-9 flex-1 py-0')}
              placeholder="Yeni liste adı, ör. Barolar"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <Button size="sm" type="submit" disabled={!newName.trim() || create.isPending}>
              <Plus className="h-4 w-4" />
            </Button>
          </form>
          {lists.isLoading ? <LoadingState label="Listeler yükleniyor…" /> : null}
          {!lists.isLoading && !rows.length ? (
            <p className="px-1 text-sm text-slate-500">Henüz liste yok. Barolar, serbest muhasebeciler, kooperatif odaları gibi listeler oluşturun.</p>
          ) : null}
          <div className="space-y-1">
            {rows.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setOpenId(l.id)}
                className={cn(
                  'flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-slate-50',
                  openId === l.id && 'bg-green-50 font-medium text-green-800 hover:bg-green-50',
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Users className="h-4 w-4 shrink-0" />
                  <span className="truncate">{l.name}</span>
                </span>
                <span className="text-xs text-slate-500">{l.total}</span>
              </button>
            ))}
          </div>
        </CardBody>
      </Card>
      {open ? (
        <ListDetail key={open.id} list={open} onDeleted={() => setOpenId(null)} />
      ) : (
        <EmptyState title="Bir liste seçin" description="Soldan bir liste seçin ya da yeni liste oluşturun. Kişileri Excel'den toplu yükleyebilirsiniz." />
      )}
    </div>
  )
}

function ListDetail({ list, onDeleted }: { list: EmailListRow; onDeleted: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToastStore((s) => s.show)
  const [q, setQ] = useState('')
  const [page, setPage] = useAdminPage()
  const [single, setSingle] = useState<ImportRow>({ email: '', name: '', organization: '', city: '' })
  const [pending, setPending] = useState<{ fileName: string; rows: ImportRow[] } | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const members = useQuery({
    queryKey: ['admin', 'email', 'list-members', list.id],
    queryFn: async () =>
      (await adminApi.get<{ data?: ListMember[] }>(`/admin/email/lists/${encodeURIComponent(list.id)}/members`)).data?.data ?? [],
  })
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'email', 'list-members', list.id] })
    await queryClient.invalidateQueries({ queryKey: ['admin', 'email', 'lists'] })
    await queryClient.invalidateQueries({ queryKey: ['admin', 'email', 'contacts'] })
  }
  const addRows = async (rows: ImportRow[]) => {
    setBusy(true)
    try {
      const res = await adminApi.post<{ data?: { added: number; updated: number; invalid: number } }>(
        `/admin/email/lists/${encodeURIComponent(list.id)}/members`,
        { rows },
        { timeout: 300_000 },
      )
      const d = res.data?.data
      toast(
        `${d?.added ?? 0} kişi eklendi${d?.updated ? `, ${d.updated} kişi güncellendi` : ''}${d?.invalid ? `, ${d.invalid} geçersiz adres atlandı` : ''}`,
        'success',
      )
      await refresh()
      return true
    } catch (err) {
      toast(getErrorMessage(err, 'Kişiler eklenemedi'), 'error')
      return false
    } finally {
      setBusy(false)
    }
  }
  const onFile = async (file: File) => {
    try {
      const rows = await readSpreadsheet(file)
      if (!rows.length) {
        toast('Dosyada e-posta adresi bulunamadı. İlk satırda "E-posta" başlıklı bir sütun olmalı.', 'error')
        return
      }
      setPending({ fileName: file.name, rows })
    } catch (err) {
      toast(getErrorMessage(err, 'Dosya okunamadı'), 'error')
    }
  }
  const removeMember = async (id: string) => {
    try {
      await adminApi.delete(`/admin/email/lists/${encodeURIComponent(list.id)}/members/${encodeURIComponent(id)}`)
      await refresh()
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }
  const removeList = async () => {
    try {
      await adminApi.delete(`/admin/email/lists/${encodeURIComponent(list.id)}`)
      setConfirmDelete(false)
      await refresh()
      onDeleted()
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }
  const rows = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase('tr')
    return (members.data ?? []).filter(
      (m) => !needle || `${m.email} ${m.name ?? ''} ${m.organization ?? ''} ${m.city ?? ''}`.toLocaleLowerCase('tr').includes(needle),
    )
  }, [members.data, q])
  const validPending = pending ? pending.rows.filter((r) => LOOKS_EMAIL.test(r.email)) : []

  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-lg font-semibold text-slate-900">{list.name}</div>
              <div className="text-xs text-slate-500">
                {list.total} kişi · {list.consented} kişinin kampanya izni var{list.revoked ? ` · ${list.revoked} kişi abonelikten çıktı` : ''}
              </div>
            </div>
            <div className="flex gap-2">
              <label
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700',
                  busy && 'pointer-events-none opacity-60',
                )}
              >
                <FileSpreadsheet className="h-4 w-4" />
                Excel / CSV yükle
                <input
                  type="file"
                  accept=".xlsx,.csv,.txt,.xls"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    if (f) void onFile(f)
                  }}
                />
              </label>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="mr-1 h-4 w-4" />
                Listeyi sil
              </Button>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Excel'in ilk satırına başlık yazın: <strong>E-posta</strong> (zorunlu), <strong>Ad Soyad</strong>, <strong>Kurum</strong>,{' '}
            <strong>Şehir</strong>. Aynı adres ikinci kez eklenmez, bilgileri güncellenir. Abonelikten çıkanlara hiçbir zaman gönderilmez.
          </p>

          {pending ? (
            <div className="space-y-2 rounded-md border border-green-200 bg-green-50 p-3">
              <div className="text-sm text-slate-800">
                <strong>{pending.fileName}</strong>: {validPending.length} geçerli e-posta bulundu
                {pending.rows.length - validPending.length ? ` (${pending.rows.length - validPending.length} geçersiz satır atlanacak)` : ''}.
                İlk satırlar:
              </div>
              <div className="overflow-x-auto rounded border border-green-100 bg-white">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-2 py-1 text-left">E-posta</th>
                      <th className="px-2 py-1 text-left">Ad Soyad</th>
                      <th className="px-2 py-1 text-left">Kurum</th>
                      <th className="px-2 py-1 text-left">Şehir</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validPending.slice(0, 5).map((r) => (
                      <tr key={r.email} className="border-t border-slate-100">
                        <td className="px-2 py-1">{r.email}</td>
                        <td className="px-2 py-1">{r.name || '—'}</td>
                        <td className="px-2 py-1">{r.organization || '—'}</td>
                        <td className="px-2 py-1">{r.city || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={busy || !validPending.length}
                  onClick={() => void addRows(validPending).then((ok) => ok && setPending(null))}
                >
                  {busy ? 'Ekleniyor…' : `${validPending.length} kişiyi listeye ekle`}
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setPending(null)} disabled={busy}>
                  Vazgeç
                </Button>
              </div>
            </div>
          ) : null}

          <form
            className="grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_0.8fr_auto]"
            onSubmit={(e) => {
              e.preventDefault()
              if (!LOOKS_EMAIL.test(single.email.trim())) {
                toast('Geçerli bir e-posta adresi yazın', 'error')
                return
              }
              void addRows([{ ...single, email: single.email.trim().toLowerCase() }]).then(
                (ok) => ok && setSingle({ email: '', name: '', organization: '', city: '' }),
              )
            }}
          >
            <input className={cn(fieldClass, 'h-9 py-0')} placeholder="E-posta" value={single.email} onChange={(e) => setSingle({ ...single, email: e.target.value })} />
            <input className={cn(fieldClass, 'h-9 py-0')} placeholder="Ad Soyad" value={single.name} onChange={(e) => setSingle({ ...single, name: e.target.value })} />
            <input className={cn(fieldClass, 'h-9 py-0')} placeholder="Kurum" value={single.organization} onChange={(e) => setSingle({ ...single, organization: e.target.value })} />
            <input className={cn(fieldClass, 'h-9 py-0')} placeholder="Şehir" value={single.city} onChange={(e) => setSingle({ ...single, city: e.target.value })} />
            <Button size="sm" type="submit" disabled={busy}>
              <Plus className="mr-1 h-4 w-4" />
              Ekle
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-3 p-3">
          <input className={cn(fieldClass, 'h-8 w-64 py-0')} placeholder="Ara" value={q} onChange={(e) => setQ(e.target.value)} />
          {members.isLoading ? <LoadingState label="Kişiler yükleniyor…" /> : null}
          <Table>
            <THead>
              <TR>
                <TH>E-posta</TH>
                <TH>Ad Soyad</TH>
                <TH>Kurum</TH>
                <TH>Şehir</TH>
                <TH>İzin</TH>
                <TH> </TH>
              </TR>
            </THead>
            <TBody>
              {pageSlice(rows, page).map((m) => (
                <TR key={m.id}>
                  <TD className="text-sm">{m.email}</TD>
                  <TD className="text-sm">{m.name || '—'}</TD>
                  <TD className="text-sm">{m.organization || '—'}</TD>
                  <TD className="text-sm">{m.city || '—'}</TD>
                  <TD>
                    {m.consent === 'granted' ? <Badge tone="success">İzinli</Badge> : null}
                    {m.consent === 'revoked' ? <Badge tone="danger">Çıktı</Badge> : null}
                    {!m.consent ? <span className="text-xs text-slate-400">—</span> : null}
                  </TD>
                  <TD>
                    <Button size="sm" variant="ghost" onClick={() => void removeMember(m.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          {!members.isLoading && !rows.length ? <p className="py-6 text-center text-sm text-slate-500">Bu listede henüz kişi yok.</p> : null}
          <Pagination page={page} total={rows.length} onPageChange={setPage} />
        </CardBody>
      </Card>

      <ConfirmDialog
        open={confirmDelete}
        title={`"${list.name}" listesi silinsin mi?`}
        description="Listedeki tüm kişiler silinir. Daha önce gönderilmiş kampanyaların raporları etkilenmez."
        confirmLabel="Sil"
        tone="danger"
        onConfirm={() => void removeList()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  )
}

/* ------------------------------------------------------------- şablonlar */

function TemplatesEditor({ onUse }: { onUse: (t: Template) => void }) {
  const toast = useToastStore((s) => s.show)
  const queryClient = useQueryClient()
  const query = useTemplates()
  const [list, setList] = useState<Template[]>([])
  const [openId, setOpenId] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (query.data) {
      setList(query.data)
      setDirty(false)
    }
  }, [query.data])

  const update = (id: string, patch: Partial<Template>) => {
    setList((l) => l.map((t) => (t.id === id ? { ...t, ...patch } : t)))
    setDirty(true)
  }
  const save = async () => {
    setSaving(true)
    try {
      await pageContentService.updateByKey(TEMPLATES_KEY, { templates: list })
      toast('Şablonlar kaydedildi', 'success')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'email', 'templates'] })
    } catch (err) {
      toast(getErrorMessage(err, 'Kaydedilemedi'), 'error')
    } finally {
      setSaving(false)
    }
  }

  if (query.isLoading) return <LoadingState label="Şablonlar yükleniyor…" />
  return (
    <div className="space-y-3">
      {list.map((t) => (
        <Card key={t.id}>
          <CardBody className="space-y-3 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpenId(openId === t.id ? null : t.id)}>
                <span className="text-sm font-semibold text-slate-900">{t.name}</span>
                <span className="ml-2 text-xs text-slate-500">{KIND_LABEL[t.kind]}</span>
              </button>
              <Button size="sm" onClick={() => onUse(t)}>
                Bu şablonla kampanya yaz
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-red-600"
                aria-label="Şablonu sil"
                onClick={() => {
                  setList((l) => l.filter((x) => x.id !== t.id))
                  setDirty(true)
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            {openId === t.id ? (
              <div className="grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Şablon adı">
                    <input className={cn(fieldClass, 'h-9 py-0')} value={t.name} onChange={(e) => update(t.id, { name: e.target.value })} />
                  </Field>
                  <Field label="Tür">
                    <select className={cn(fieldClass, 'h-9 py-0')} value={t.kind} onChange={(e) => update(t.id, { kind: e.target.value as Kind })}>
                      {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
                        <option key={k} value={k}>
                          {KIND_LABEL[k]}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <Field label="Konu">
                  <input className={cn(fieldClass, 'h-9 py-0')} value={t.subject} onChange={(e) => update(t.id, { subject: e.target.value })} />
                </Field>
                <Field label="Metin" hint={WRITING_HELP}>
                  <textarea className={cn(fieldClass, 'leading-relaxed')} rows={10} value={t.body} onChange={(e) => update(t.id, { body: e.target.value })} />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Düğme yazısı">
                    <input className={cn(fieldClass, 'h-9 py-0')} value={t.ctaLabel} onChange={(e) => update(t.id, { ctaLabel: e.target.value })} />
                  </Field>
                  <Field label="Düğme bağlantısı">
                    <input className={cn(fieldClass, 'h-9 py-0')} value={t.ctaUrl} onChange={(e) => update(t.id, { ctaUrl: e.target.value })} />
                  </Field>
                </div>
              </div>
            ) : null}
          </CardBody>
        </Card>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => {
            const t: Template = {
              id: `sablon-${Date.now()}`,
              name: 'Yeni şablon',
              kind: 'marketing',
              subject: '',
              body: 'Merhaba {{ad}},\n\n\n\nWoontegra',
              ctaLabel: '',
              ctaUrl: '',
            }
            setList((l) => [...l, t])
            setOpenId(t.id)
            setDirty(true)
          }}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Şablon ekle
        </Button>
        <Button onClick={() => void save()} disabled={!dirty || saving}>
          <Save className="mr-1.5 h-4 w-4" />
          {saving ? 'Kaydediliyor…' : 'Şablonları kaydet'}
        </Button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------- alıcılar */

function ContactList() {
  const query = useContacts()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'all' | 'granted' | 'none' | 'revoked'>('all')
  const [page, setPage] = useAdminPage()
  const rows = useMemo(() => {
    const term = q.trim().toLocaleLowerCase('tr-TR')
    return (query.data?.contacts ?? []).filter(
      (c) =>
        (filter === 'all' || c.consent === filter) &&
        (!term || c.email.includes(term) || c.name.toLocaleLowerCase('tr-TR').includes(term)),
    )
  }, [query.data, q, filter])
  useEffect(() => setPage(1), [q, filter, setPage])

  if (query.isLoading) return <LoadingState label="Alıcı listesi hazırlanıyor…" />
  if (query.isError) return <EmptyState title="Yüklenemedi" description={getErrorMessage(query.error)} />
  const all = query.data?.contacts ?? []
  return (
    <Card>
      <CardBody className="space-y-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <input className={cn(fieldClass, 'h-9 max-w-xs py-0')} placeholder="Ad veya e-posta ara…" value={q} onChange={(e) => setQ(e.target.value)} />
          {(
            [
              ['all', `Tümü (${all.length})`],
              ['granted', `İzinli (${all.filter((c) => c.consent === 'granted').length})`],
              ['none', `İzinsiz (${all.filter((c) => c.consent === 'none').length})`],
              ['revoked', `Abonelikten çıkan (${all.filter((c) => c.consent === 'revoked').length})`],
            ] as const
          ).map(([id, label]) => (
            <Button key={id} size="sm" variant={filter === id ? 'primary' : 'secondary'} onClick={() => setFilter(id)}>
              {label}
            </Button>
          ))}
        </div>
        <Table>
          <THead>
            <TR>
              <TH>Ad</TH>
              <TH>E-posta</TH>
              <TH>Nereden</TH>
              <TH>Satın aldı mı</TH>
              <TH>Kampanya izni</TH>
            </TR>
          </THead>
          <TBody>
            {pageSlice(rows, page).map((c) => (
              <TR key={c.email}>
                <TD className="font-medium">{c.name || '—'}</TD>
                <TD>{c.email}</TD>
                <TD className="text-xs text-slate-600">{c.sources.join(', ')}</TD>
                <TD>{c.isBuyer ? <Badge tone="success">Evet</Badge> : <span className="text-xs text-slate-400">Hayır</span>}</TD>
                <TD>
                  {c.consent === 'granted' ? (
                    <Badge tone="success">İzin var</Badge>
                  ) : c.consent === 'revoked' ? (
                    <Badge tone="danger">Abonelikten çıktı</Badge>
                  ) : (
                    <Badge tone="default">İzin yok</Badge>
                  )}
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
        <Pagination page={page} total={rows.length} onPageChange={setPage} />
      </CardBody>
    </Card>
  )
}
