import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, Plus, Save, Send, Trash2 } from 'lucide-react'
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
  'Paragrafları boş satırla ayırın. Kalın yazı için **yazı**, madde için satır başına "- " yazın. {{ad}} alıcının adıyla değişir.'

/* ------------------------------------------------------------- sayfa */

type Tab = 'campaigns' | 'new' | 'templates' | 'contacts'

export function AdminEmailCampaignsPage() {
  const [tab, setTab] = useState<Tab>('campaigns')
  const [startFrom, setStartFrom] = useState<Template | null>(null)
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
            ['contacts', 'Alıcılar'],
          ] as const
        ).map(([id, label]) => (
          <Button key={id} size="sm" variant={tab === id ? 'primary' : 'secondary'} onClick={() => setTab(id)}>
            {label}
          </Button>
        ))}
      </div>
      {tab === 'campaigns' ? <CampaignList /> : null}
      {tab === 'new' ? <Composer key={startFrom?.id ?? 'blank'} initial={startFrom} onSent={() => setTab('campaigns')} /> : null}
      {tab === 'templates' ? (
        <TemplatesEditor
          onUse={(t) => {
            setStartFrom(t)
            setTab('new')
          }}
        />
      ) : null}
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

function CampaignList() {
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
                  <TD className="text-xs">{AUDIENCE_LABEL[c.audience] ?? c.audience}</TD>
                  <TD className="font-mono text-xs">{c.couponCode || '—'}</TD>
                  <TD className="whitespace-nowrap text-xs">
                    {c.sentCount} / {c.totalCount}
                    {c.failedCount ? <span className="ml-1 text-red-600">({c.failedCount} hata)</span> : null}
                  </TD>
                  <TD>
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </TD>
                  <TD className="whitespace-nowrap text-xs">{formatDateTime(c.createdAt)}</TD>
                  <TD>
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

  const payload = { kind, subject, body, couponCode, ctaLabel, ctaUrl, audience, onlyConsented }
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
