import { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, ChevronDown, ExternalLink, Plus, RotateCcw, Save, Trash2 } from 'lucide-react'
import { adminApi, getErrorMessage } from '@/api/client'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { cn } from '@/lib/cn'
import { AVUKAT_SITELERI_PATH } from '@/data/avukatSiteleriProduct'
import {
  AVUKAT_PACKAGE_LABELS,
  AVUKAT_PRICES_KEY,
  DEFAULT_AVUKAT_PRICES,
  formatAvukatTl,
  normalizeAvukatPrices,
  type AvukatPackageId,
  type AvukatPrices,
} from '@/data/avukatSiteleriPrices'
import { legalTypeToPublicHref } from '@/lib/legalSlugs'
import { pageContentService } from '@/services/pageContentService'
import { useToastStore } from '@/store/toastStore'
import { LEGAL_TYPE_LABELS, type LegalDocType } from '@/types/legalDocuments'
import {
  LEGAL_PAGE_DEFINITIONS,
  normalizeLegalPageContent,
  type LegalPageContent,
  type LegalPageSection,
} from '@/types/legalPageContent'

/* -------------------------------------------------------------------------- */
/* Ortak                                                                       */
/* -------------------------------------------------------------------------- */

const BACKUP_SUFFIX = '__onceki'

const fieldClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

function Field({
  label,
  hint,
  value,
  onChange,
  rows,
}: {
  label: string
  hint?: string
  value: string
  onChange: (v: string) => void
  rows?: number
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium text-slate-700">{label}</span>
      {hint ? <span className="block text-xs text-slate-500">{hint}</span> : null}
      {rows && rows > 1 ? (
        <textarea className={cn(fieldClass, 'leading-relaxed')} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={cn(fieldClass, 'h-10 py-0')} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  )
}

function rowsFor(text: string, min = 3, max = 18): number {
  const lines = text.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 90)), 0)
  return Math.min(max, Math.max(min, lines + 1))
}

type Tab = 'legal' | 'contracts' | 'pages' | 'avukat'

const TABS: { id: Tab; label: string; description: string }[] = [
  { id: 'legal', label: 'Yasal sayfalar', description: 'KVKK, Gizlilik, Çerez ve diğer yasal sayfalar.' },
  {
    id: 'contracts',
    label: 'Ödeme ekranı sözleşmeleri',
    description: 'Satın alırken onaylanan Mesafeli Satış, Ön Bilgilendirme ve diğer sözleşmeler.',
  },
  { id: 'pages', label: 'Diğer sayfalar', description: 'Hakkımızda, Ana Sayfa, İletişim gibi sayfaların yazıları.' },
  {
    id: 'avukat',
    label: 'Avukat Siteleri fiyatları',
    description: 'Avukat Siteleri sayfasındaki paket fiyatları (KDV dahil). Kaydettiğiniz anda sitede görünür.',
  },
]

export function AdminPagesPage() {
  const [tab, setTab] = useState<Tab>('legal')
  return (
    <div className="space-y-6">
      <PageHeader
        title="Sayfalar"
        description="Sitedeki sayfaların yazılarını buradan değiştirebilirsiniz. Kaydettiğiniz anda sitede görünür; her kayıttan önce önceki hali saklanır."
      />
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Button key={t.id} size="sm" variant={tab === t.id ? 'primary' : 'secondary'} onClick={() => setTab(t.id)}>
            {t.label}
          </Button>
        ))}
      </div>
      <p className="text-sm text-slate-500">{TABS.find((t) => t.id === tab)?.description}</p>
      {tab === 'legal' ? <LegalPagesEditor /> : null}
      {tab === 'contracts' ? <ContractsEditor /> : null}
      {tab === 'pages' ? <OtherPagesEditor /> : null}
      {tab === 'avukat' ? <AvukatPricesEditor /> : null}
    </div>
  )
}

function PagePicker<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { key: T; label: string }[]
  value: T
  onChange: (key: T) => void
}) {
  return (
    <label className="block max-w-md space-y-1.5">
      <span className="block text-sm font-medium text-slate-700">Düzenlenecek sayfa</span>
      <select className={cn(fieldClass, 'h-10 py-0')} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {items.map((i) => (
          <option key={i.key} value={i.key}>
            {i.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function SaveBar({
  dirty,
  saving,
  onSave,
  onRestoreBackup,
  hasBackup,
  onResetDefault,
  previewHref,
}: {
  dirty: boolean
  saving: boolean
  onSave: () => void
  onRestoreBackup?: () => void
  hasBackup?: boolean
  onResetDefault?: () => void
  previewHref?: string
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3 py-3 shadow-sm backdrop-blur">
      <Button onClick={onSave} disabled={!dirty || saving}>
        <Save className="mr-1.5 h-4 w-4" />
        {saving ? 'Kaydediliyor…' : 'Kaydet ve yayınla'}
      </Button>
      {dirty ? <span className="text-xs font-medium text-amber-700">Kaydedilmemiş değişiklik var</span> : null}
      <span className="flex-1" />
      {previewHref ? (
        <a href={previewHref} target="_blank" rel="noopener noreferrer">
          <Button variant="ghost" size="sm">
            <ExternalLink className="mr-1.5 h-4 w-4" />
            Sitede gör
          </Button>
        </a>
      ) : null}
      {onRestoreBackup ? (
        <Button variant="secondary" size="sm" onClick={onRestoreBackup} disabled={!hasBackup}>
          <RotateCcw className="mr-1.5 h-4 w-4" />
          Önceki kayda dön
        </Button>
      ) : null}
      {onResetDefault ? (
        <Button variant="secondary" size="sm" onClick={onResetDefault}>
          Hazır metne dön
        </Button>
      ) : null}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 1) Yasal sayfalar                                                          */
/* -------------------------------------------------------------------------- */

const AUTO_SECTION_LABEL: Record<string, string> = {
  'company-details': 'Bu bölümün altında şirket bilgileri (unvan, adres, MERSİS vb.) otomatik gösterilir.',
  'cookie-inventory-category': 'Bu bölümün altında çerez listesi otomatik gösterilir.',
  'cookie-inventory-all': 'Bu bölümün altında tüm çerez listesi otomatik gösterilir.',
  'cookie-preferences': 'Bu bölümün altında çerez tercihleri düğmesi otomatik gösterilir.',
}

function LegalPagesEditor() {
  const toast = useToastStore((s) => s.show)
  const queryClient = useQueryClient()
  const items = LEGAL_PAGE_DEFINITIONS.map((d) => ({ key: d.key as string, label: d.label }))
  const [pageKey, setPageKey] = useState<string>(items[0]!.key)
  const def = LEGAL_PAGE_DEFINITIONS.find((d) => d.key === pageKey)!

  const raw = useQuery({
    queryKey: ['admin', 'pages', 'raw', pageKey],
    queryFn: () => pageContentService.getRawByKey(pageKey),
  })
  const backup = useQuery({
    queryKey: ['admin', 'pages', 'raw', pageKey + BACKUP_SUFFIX],
    queryFn: () => pageContentService.getRawByKey(pageKey + BACKUP_SUFFIX),
  })

  const [draft, setDraft] = useState<LegalPageContent | null>(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  // Bölümler kapalı gelir; tıklanan açılır. Uzun sayfalarda kaydırmayı azaltır.
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set())
  const toggleOpen = (id: string) =>
    setOpenIds((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  useEffect(() => {
    if (raw.isSuccess) {
      setDraft(normalizeLegalPageContent(raw.data, def.defaults))
      setDirty(false)
    }
  }, [raw.isSuccess, raw.data, def.defaults])

  const update = (patch: Partial<LegalPageContent>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d))
    setDirty(true)
  }
  const updateSection = (index: number, patch: Partial<LegalPageSection>) => {
    setDraft((d) => (d ? { ...d, sections: d.sections.map((s, i) => (i === index ? { ...s, ...patch } : s)) } : d))
    setDirty(true)
  }
  const moveSection = (index: number, dir: -1 | 1) => {
    setDraft((d) => {
      if (!d) return d
      const next = [...d.sections]
      const j = index + dir
      if (j < 0 || j >= next.length) return d
      ;[next[index], next[j]] = [next[j]!, next[index]!]
      return { ...d, sections: next.map((s, i) => ({ ...s, order: i })) }
    })
    setDirty(true)
  }
  const removeSection = (index: number) => {
    setDraft((d) => (d ? { ...d, sections: d.sections.filter((_, i) => i !== index).map((s, i) => ({ ...s, order: i })) } : d))
    setDirty(true)
  }
  const addSection = () => {
    setDraft((d) =>
      d
        ? {
            ...d,
            sections: [
              ...d.sections,
              { id: `bolum-${Date.now()}`, title: 'Yeni bölüm', body: '', order: d.sections.length, active: true },
            ],
          }
        : d,
    )
    setDirty(true)
  }

  const save = async () => {
    if (!draft) return
    setSaving(true)
    try {
      if (raw.data) await pageContentService.updateByKey(pageKey + BACKUP_SUFFIX, raw.data)
      const base = raw.data && typeof raw.data === 'object' ? raw.data : {}
      const content = {
        ...base,
        ...draft,
        sections: draft.sections.map((s, i) => ({
          ...s,
          order: i,
          listItems: s.listItems?.map((x) => x.trim()).filter(Boolean),
        })),
      }
      await pageContentService.updateByKey(pageKey, content as unknown as Record<string, unknown>)
      toast('Kaydedildi, sitede yayında', 'success')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'pages', 'raw', pageKey] })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'pages', 'raw', pageKey + BACKUP_SUFFIX] })
    } catch (err) {
      toast(getErrorMessage(err, 'Kaydedilemedi'), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <PagePicker
        items={items}
        value={pageKey}
        onChange={(k) => {
          if (dirty && !window.confirm('Kaydedilmemiş değişiklikler kaybolacak. Devam edilsin mi?')) return
          setPageKey(k)
          setDraft(null)
        }}
      />
      {raw.isLoading || !draft ? <LoadingState label="Sayfa yükleniyor…" /> : null}
      {raw.isError ? <EmptyState title="Sayfa yüklenemedi" description={getErrorMessage(raw.error)} /> : null}
      {draft ? (
        <>
          <Card>
            <CardBody className="space-y-4">
              <Field label="Sayfa başlığı" value={draft.title} onChange={(v) => update({ title: v })} />
              <Field
                label="Başlığın altındaki açıklama"
                value={draft.description}
                rows={rowsFor(draft.description, 2, 6)}
                onChange={(v) => update({ description: v })}
              />
              <Field
                label="Son güncelleme tarihi"
                hint="Boş bırakırsanız şirket bilgilerindeki tarih gösterilir. Örnek: 29 Kasım 2026"
                value={draft.updatedAtLabel}
                onChange={(v) => update({ updatedAtLabel: v })}
              />
            </CardBody>
          </Card>

          <div className="rounded-lg border border-sky-200 bg-sky-50/60 px-4 py-3 text-xs leading-relaxed text-sky-950">
            Metinde bağlantı vermek için <code className="rounded bg-white px-1">[görünen yazı](/adres)</code> yazın. Örnek:{' '}
            <code className="rounded bg-white px-1">[Çerez Politikası](/cerez-politikasi)</code>. Paragrafları boş satırla
            ayırın. Madde listesinde her satır bir madde olur.
          </div>

          <div className="flex justify-end">
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                setOpenIds(openIds.size ? new Set() : new Set(draft.sections.map((s) => s.id)))
              }
            >
              {openIds.size ? 'Hepsini kapat' : 'Hepsini aç'}
            </Button>
          </div>

          {draft.sections.map((s, i) => (
            <Card key={s.id} className={!s.active ? 'opacity-60' : undefined}>
              <CardBody className="space-y-3 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleOpen(s.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    aria-expanded={openIds.has(s.id)}
                  >
                    <ChevronDown
                      className={cn('h-4 w-4 shrink-0 text-slate-400 transition', openIds.has(s.id) && 'rotate-180')}
                    />
                    <Badge tone="default">{i + 1}</Badge>
                    <span className="truncate text-sm font-semibold text-slate-900">{s.title || 'Başlıksız bölüm'}</span>
                  </button>
                  <label className="flex items-center gap-1.5 text-xs text-slate-600">
                    <input type="checkbox" checked={s.active} onChange={(e) => updateSection(i, { active: e.target.checked })} />
                    Sitede göster
                  </label>
                  <Button size="sm" variant="ghost" onClick={() => moveSection(i, -1)} disabled={i === 0} aria-label="Yukarı taşı">
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => moveSection(i, 1)}
                    disabled={i === draft.sections.length - 1}
                    aria-label="Aşağı taşı"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  {!s.kind || s.kind === 'default' ? (
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => removeSection(i)} aria-label="Bölümü sil">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  ) : null}
                </div>
                {openIds.has(s.id) ? (
                  <>
                {s.kind && AUTO_SECTION_LABEL[s.kind] ? (
                  <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">{AUTO_SECTION_LABEL[s.kind]}</p>
                ) : null}
                <Field label="Bölüm başlığı" value={s.title} onChange={(v) => updateSection(i, { title: v })} />
                <Field label="Metin" value={s.body} rows={rowsFor(s.body)} onChange={(v) => updateSection(i, { body: v })} />
                <Field
                  label="Madde listesi"
                  hint="Her satır bir madde. Madde yoksa boş bırakın."
                  value={(s.listItems ?? []).join('\n')}
                  rows={rowsFor((s.listItems ?? []).join('\n'), 2)}
                  onChange={(v) => updateSection(i, { listItems: v.split('\n') })}
                />
                  </>
                ) : null}
              </CardBody>
            </Card>
          ))}

          <Button variant="secondary" onClick={addSection}>
            <Plus className="mr-1.5 h-4 w-4" />
            Bölüm ekle
          </Button>

          <SaveBar
            dirty={dirty}
            saving={saving}
            onSave={() => void save()}
            previewHref={def.path}
            hasBackup={Boolean(backup.data)}
            onRestoreBackup={() => {
              if (!backup.data) return
              setDraft(normalizeLegalPageContent(backup.data, def.defaults))
              setDirty(true)
              toast('Önceki kayıt yüklendi. Kaydet derseniz sitede o hali yayınlanır.', 'success')
            }}
            onResetDefault={() => setConfirmReset(true)}
          />
          <ConfirmDialog
            open={confirmReset}
            title="Hazır metne dönülsün mü?"
            description="Sitenin kurulumdaki hazır metni yüklenir. Kaydet demeden sitede bir şey değişmez."
            confirmLabel="Yükle"
            onCancel={() => setConfirmReset(false)}
            onConfirm={() => {
              setDraft(structuredClone(def.defaults))
              setDirty(true)
              setConfirmReset(false)
            }}
          />
        </>
      ) : null}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 2) Ödeme ekranı sözleşmeleri (HTML <-> sade metin)                          */
/* -------------------------------------------------------------------------- */

type AdminLegalDocument = {
  id: string
  type: string
  title: string
  content: string
  version: number
  isActive: boolean
}

async function listLegalDocuments(): Promise<AdminLegalDocument[]> {
  const res = await adminApi.get<{ success: boolean; data?: unknown }>('/admin/legal-documents')
  const rows = Array.isArray(res.data?.data) ? (res.data.data as Record<string, unknown>[]) : []
  return rows
    .map((r) => ({
      id: String(r.id ?? ''),
      type: String(r.type ?? ''),
      title: String(r.title ?? ''),
      content: String(r.content ?? ''),
      version: Number(r.version ?? 1) || 1,
      isActive: r.isActive !== false,
    }))
    .filter((d) => d.id && d.isActive)
}

function inlineToText(node: Node): string {
  let out = ''
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      out += (child.textContent ?? '').replace(/\s+/g, ' ')
      return
    }
    if (!(child instanceof HTMLElement)) return
    const tag = child.tagName.toLowerCase()
    if (tag === 'br') out += '\n'
    else if (tag === 'strong' || tag === 'b') out += `**${inlineToText(child).trim()}**`
    else if (tag === 'a') out += `[${inlineToText(child).trim()}](${child.getAttribute('href') ?? ''})`
    else out += inlineToText(child)
  })
  return out
}

/** Sözleşme HTML'ini panelde düzenlenebilir sade metne çevirir. */
export function legalHtmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(`<div id="r">${html}</div>`, 'text/html')
  let root: Element = doc.getElementById('r')!
  if (root.children.length === 1 && root.firstElementChild?.classList.contains('legal-doc')) root = root.firstElementChild
  const blocks: string[] = []
  const walk = (el: Element) => {
    el.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const t = (node.textContent ?? '').trim()
        if (t) blocks.push(t)
        return
      }
      if (!(node instanceof HTMLElement)) return
      const tag = node.tagName.toLowerCase()
      if (/^h[1-6]$/.test(tag)) blocks.push(`## ${inlineToText(node).trim()}`)
      else if (tag === 'p') {
        const text = inlineToText(node)
          .split('\n')
          .map((l) => l.trim())
          .join('\n')
          .trim()
        if (!text) return
        blocks.push(node.classList.contains('legal-block') ? text.split('\n').map((l) => `> ${l}`).join('\n') : text)
      } else if (tag === 'ul' || tag === 'ol') {
        const ordered = tag === 'ol'
        const lines = Array.from(node.children)
          .filter((li) => li.tagName.toLowerCase() === 'li')
          .map((li, i) => `${ordered ? `${i + 1}.` : '-'} ${inlineToText(li).replace(/\s*\n\s*/g, ' ').trim()}`)
        if (lines.length) blocks.push(lines.join('\n'))
      } else if (tag === 'div' || tag === 'section') walk(node)
      else {
        const t = inlineToText(node).trim()
        if (t) blocks.push(t)
      }
    })
  }
  walk(root)
  return blocks.join('\n\n')
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function inlineToHtml(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) => `<a href="${href.replace(/"/g, '&quot;')}">${label}</a>`)
    .replace(/\n/g, '<br />')
}

/** Paneldeki sade metni sözleşme HTML'ine geri çevirir. */
export function legalTextToHtml(text: string): string {
  const parts = text
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
  const html = parts.map((p) => {
    // {{productList}} gibi tek başına duran alanlar HTML blok üretir; paragrafa sarılmaz.
    if (/^\{\{[A-Za-z0-9_.]+\}\}$/.test(p)) return p
    if (p.startsWith('## ')) return `<h2>${inlineToHtml(p.slice(3).trim())}</h2>`
    const lines = p.split('\n')
    if (lines.every((l) => /^-\s+/.test(l))) return `<ul>\n${lines.map((l) => `<li>${inlineToHtml(l.replace(/^-\s+/, ''))}</li>`).join('\n')}\n</ul>`
    if (lines.every((l) => /^\d+\.\s+/.test(l))) return `<ol>\n${lines.map((l) => `<li>${inlineToHtml(l.replace(/^\d+\.\s+/, ''))}</li>`).join('\n')}\n</ol>`
    if (lines.every((l) => l.startsWith('>'))) return `<p class="legal-block">${inlineToHtml(lines.map((l) => l.replace(/^>\s?/, '')).join('\n'))}</p>`
    return `<p>${inlineToHtml(p)}</p>`
  })
  return `<div class="legal-doc">\n${html.join('\n')}\n</div>`
}

function ContractsEditor() {
  const toast = useToastStore((s) => s.show)
  const queryClient = useQueryClient()
  const docs = useQuery({ queryKey: ['admin', 'pages', 'legal-documents'], queryFn: listLegalDocuments })
  const items = useMemo(
    () => (docs.data ?? []).map((d) => ({ key: d.id, label: LEGAL_TYPE_LABELS[d.type as LegalDocType] ?? d.title })),
    [docs.data],
  )
  const [docId, setDocId] = useState('')
  const doc = docs.data?.find((d) => d.id === docId) ?? docs.data?.[0]
  const backupKey = doc ? `legalDoc_${doc.type}${BACKUP_SUFFIX}` : ''
  const backup = useQuery({
    queryKey: ['admin', 'pages', 'raw', backupKey],
    queryFn: () => pageContentService.getRawByKey(backupKey),
    enabled: Boolean(backupKey),
  })

  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!doc) return
    setTitle(doc.title)
    setText(legalHtmlToText(doc.content))
    setDirty(false)
  }, [doc?.id, doc?.version]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    if (!doc) return
    setSaving(true)
    try {
      await pageContentService.updateByKey(backupKey, { title: doc.title, content: doc.content, version: doc.version })
      await adminApi.patch(`/admin/legal-documents/${encodeURIComponent(doc.id)}`, {
        title: title.trim() || doc.title,
        content: legalTextToHtml(text),
        version: doc.version + 1,
      })
      toast('Kaydedildi. Yeni siparişlerde bu metin kullanılır.', 'success')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'pages', 'legal-documents'] })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'pages', 'raw', backupKey] })
    } catch (err) {
      toast(getErrorMessage(err, 'Kaydedilemedi'), 'error')
    } finally {
      setSaving(false)
    }
  }

  if (docs.isLoading) return <LoadingState label="Sözleşmeler yükleniyor…" />
  if (docs.isError) return <EmptyState title="Sözleşmeler yüklenemedi" description={getErrorMessage(docs.error)} />
  if (!doc) return <EmptyState title="Sözleşme yok" description="Düzenlenecek sözleşme bulunamadı." />

  return (
    <div className="space-y-5">
      <PagePicker
        items={items}
        value={doc.id}
        onChange={(k) => {
          if (dirty && !window.confirm('Kaydedilmemiş değişiklikler kaybolacak. Devam edilsin mi?')) return
          setDocId(k)
        }}
      />
      <div className="rounded-lg border border-sky-200 bg-sky-50/60 px-4 py-3 text-xs leading-relaxed text-sky-950">
        <p>
          <strong>Yazım kuralları:</strong> Başlık için satırın başına <code className="rounded bg-white px-1">## </code>{' '}
          yazın. Madde için <code className="rounded bg-white px-1">- </code>, kalın yazı için{' '}
          <code className="rounded bg-white px-1">**yazı**</code>, bağlantı için{' '}
          <code className="rounded bg-white px-1">[yazı](adres)</code>. Paragrafları boş satırla ayırın.
        </p>
        <p className="mt-1.5">
          <code className="rounded bg-white px-1">{'{{sellerTitle}}'}</code>,{' '}
          <code className="rounded bg-white px-1">{'{{orderNo}}'}</code> gibi süslü parantezli alanları silmeyin: sipariş
          sırasında müşteri, ürün ve tutar bilgisiyle otomatik dolar.
        </p>
        {doc.type === 'DIGITAL_IMMEDIATE_DELIVERY_WAIVER' ? (
          <p className="mt-1.5">
            Not: Ödeme ekranındaki onay kutusunun metni ürün türüne göre otomatik seçilir. Buradaki metin sitedeki sayfada
            görünür.
          </p>
        ) : null}
        <p className="mt-1.5">Bilirkişi Hesap&apos;ın kendi sözleşmeleri Bilirkişi Hesap programında yönetilir, burada yoktur.</p>
      </div>
      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <Badge tone="default">Sürüm {doc.version}</Badge>
            Kaydettiğinizde sürüm {doc.version + 1} olur. Önceki siparişlerde onaylanan metinler değişmez.
          </div>
          <Field
            label="Başlık"
            value={title}
            onChange={(v) => {
              setTitle(v)
              setDirty(true)
            }}
          />
          <Field
            label="Metin"
            value={text}
            rows={Math.min(40, rowsFor(text, 12, 40))}
            onChange={(v) => {
              setText(v)
              setDirty(true)
            }}
          />
        </CardBody>
      </Card>
      <SaveBar
        dirty={dirty}
        saving={saving}
        onSave={() => void save()}
        previewHref={legalTypeToPublicHref(doc.type)}
        hasBackup={Boolean(backup.data && typeof backup.data.content === 'string')}
        onRestoreBackup={() => {
          const b = backup.data
          if (!b || typeof b.content !== 'string') return
          setTitle(typeof b.title === 'string' ? b.title : doc.title)
          setText(legalHtmlToText(b.content))
          setDirty(true)
          toast('Önceki kayıt yüklendi. Kaydet derseniz o hali yayınlanır.', 'success')
        }}
      />
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 3) Diğer sayfalar: kayıtlı sayfa içeriğindeki yazıları bulur                */
/* -------------------------------------------------------------------------- */

const OTHER_PAGES = [
  { key: 'about', label: 'Hakkımızda', path: '/hakkimizda' },
  { key: 'home', label: 'Ana Sayfa', path: '/' },
  { key: 'contact', label: 'İletişim', path: '/iletisim' },
  { key: 'servicesPage', label: 'Hizmetler', path: '/hizmetler' },
  { key: 'solutionsPage', label: 'Çözümler', path: '/cozumler' },
] as const

type OtherPageKey = (typeof OTHER_PAGES)[number]['key']

const SKIP_KEYS = new Set([
  'id',
  'type',
  'style',
  'visibility',
  'href',
  'url',
  'src',
  'link',
  'variant',
  'mode',
  'layout',
  'icon',
  'image',
  'images',
  'desktopImage',
  'mobileImage',
  'heroImage',
  'gradient',
  'gradientStyle',
  'carousel',
  'video',
  'overlay',
  'height',
  'breadcrumbs',
  'slug',
  'key',
  'version',
  'sortOrder',
  'order',
  'color',
  'mapEmbedUrl',
])

const SKIP_KEY_PATTERN = /(Class|Color|Image|Url|Href|Icon|Id|Align|Position|Gradient|Style|Variant|Mode)$/

const KEY_LABELS: Record<string, string> = {
  title: 'Başlık',
  heroTitle: 'Üst bölüm başlığı',
  subtitle: 'Alt başlık',
  heroSubtitle: 'Üst bölüm alt başlığı',
  heroDescription: 'Üst bölüm açıklaması',
  heroEyebrow: 'Üst bölüm etiketi',
  description: 'Açıklama',
  body: 'Metin',
  text: 'Metin',
  paragraphs: 'Paragraf',
  label: 'Yazı',
  badge: 'Küçük etiket',
  eyebrow: 'Küçük etiket',
  name: 'Ad',
  question: 'Soru',
  answer: 'Cevap',
  highlight: 'Vurgulu yazı',
  quote: 'Alıntı',
  buttons: 'Düğme',
  items: 'Öğe',
  cards: 'Kart',
  steps: 'Adım',
  slides: 'Slayt',
  email: 'E-posta',
  phone: 'Telefon',
  address: 'Adres',
  formTitle: 'Form başlığı',
  seoTitle: 'Arama motoru başlığı',
  seoDescription: 'Arama motoru açıklaması',
  metaDescription: 'Arama motoru açıklaması',
  sectionTitle: 'Bölüm başlığı',
  sectionEyebrow: 'Bölüm etiketi',
  sectionDescription: 'Bölüm açıklaması',
}

type TextField = { path: (string | number)[]; label: string; value: string }

function looksTechnical(value: string): boolean {
  const v = value.trim()
  if (!v) return false
  if (/^(\/|https?:|mailto:|tel:|#[0-9a-f]{3,8}$|linear-gradient|rgba?\(|\d+(px|rem|%)$)/i.test(v)) return true
  if (!/\s/.test(v) && /^[a-z0-9-_.:]+$/.test(v) && v.length < 40) return true
  return false
}

function labelFor(path: (string | number)[]): string {
  const parts: string[] = []
  path.forEach((p, i) => {
    if (typeof p === 'number') {
      const prev = path[i - 1]
      if (prev === 'blocks') return
      const base = typeof prev === 'string' ? KEY_LABELS[prev] : undefined
      if (base && parts.length && parts[parts.length - 1] === base) parts[parts.length - 1] = `${base} ${p + 1}`
      else parts.push(`${p + 1}.`)
      return
    }
    if (p === 'settings' || p === 'content' || p === 'hero' || p === 'blocks') return
    parts.push(KEY_LABELS[p] ?? p)
  })
  return parts.join(' › ') || 'Yazı'
}

function collectTextFields(value: unknown, path: (string | number)[], out: TextField[]) {
  if (typeof value === 'string') {
    if (!looksTechnical(value)) out.push({ path, label: labelFor(path), value })
    return
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => collectTextFields(v, [...path, i], out))
    return
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SKIP_KEYS.has(k) || SKIP_KEY_PATTERN.test(k) || k.startsWith('__')) continue
      collectTextFields(v, [...path, k], out)
    }
  }
}

function setAtPath(root: unknown, path: (string | number)[], value: string): unknown {
  if (!path.length) return value
  const [head, ...rest] = path
  if (Array.isArray(root)) {
    const copy = [...root]
    copy[head as number] = setAtPath(copy[head as number], rest, value)
    return copy
  }
  const obj = (root && typeof root === 'object' ? root : {}) as Record<string, unknown>
  return { ...obj, [head as string]: setAtPath(obj[head as string], rest, value) }
}

type BlockGroup = { title: string; fields: TextField[] }

function groupFields(content: Record<string, unknown>): BlockGroup[] {
  const groups: BlockGroup[] = []
  const blocks = Array.isArray(content.blocks) ? (content.blocks as Record<string, unknown>[]) : []
  if (blocks.length) {
    blocks.forEach((b, i) => {
      const fields: TextField[] = []
      collectTextFields(b, ['blocks', i], fields)
      if (!fields.length) return
      const name = typeof b.title === 'string' && b.title.trim() ? b.title.trim() : `Bölüm ${i + 1}`
      const hidden = (b.visibility as { enabled?: boolean } | undefined)?.enabled === false
      groups.push({ title: `${i + 1}. ${name}${hidden ? ' (sitede gizli)' : ''}`, fields })
    })
    return groups
  }
  const fields: TextField[] = []
  collectTextFields(content, [], fields)
  if (fields.length) groups.push({ title: 'Sayfa yazıları', fields })
  return groups
}

function OtherPagesEditor() {
  const toast = useToastStore((s) => s.show)
  const queryClient = useQueryClient()
  const [pageKey, setPageKey] = useState<OtherPageKey>('about')
  const page = OTHER_PAGES.find((p) => p.key === pageKey)!
  const raw = useQuery({ queryKey: ['admin', 'pages', 'raw', pageKey], queryFn: () => pageContentService.getRawByKey(pageKey) })
  const backup = useQuery({
    queryKey: ['admin', 'pages', 'raw', pageKey + BACKUP_SUFFIX],
    queryFn: () => pageContentService.getRawByKey(pageKey + BACKUP_SUFFIX),
  })
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (raw.isSuccess) {
      setDraft(raw.data ? structuredClone(raw.data) : null)
      setDirty(false)
    }
  }, [raw.isSuccess, raw.data])

  const groups = useMemo(() => (draft ? groupFields(draft) : []), [draft])
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set())
  const toggleGroup = (title: string) =>
    setOpenGroups((s) => {
      const next = new Set(s)
      if (next.has(title)) next.delete(title)
      else next.add(title)
      return next
    })

  const save = async () => {
    if (!draft) return
    setSaving(true)
    try {
      if (raw.data) await pageContentService.updateByKey(pageKey + BACKUP_SUFFIX, raw.data)
      await pageContentService.updateByKey(pageKey, draft)
      toast('Kaydedildi, sitede yayında', 'success')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'pages', 'raw', pageKey] })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'pages', 'raw', pageKey + BACKUP_SUFFIX] })
    } catch (err) {
      toast(getErrorMessage(err, 'Kaydedilemedi'), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <PagePicker
        items={OTHER_PAGES.map((p) => ({ key: p.key, label: p.label }))}
        value={pageKey}
        onChange={(k) => {
          if (dirty && !window.confirm('Kaydedilmemiş değişiklikler kaybolacak. Devam edilsin mi?')) return
          setPageKey(k)
          setDraft(null)
        }}
      />
      <p className="text-xs text-slate-500">
        Burada yalnızca yazılar değişir. Görsel, renk ve bölüm düzeni için Page Builder kullanılır.
      </p>
      {raw.isLoading ? <LoadingState label="Sayfa yükleniyor…" /> : null}
      {raw.isError ? <EmptyState title="Sayfa yüklenemedi" description={getErrorMessage(raw.error)} /> : null}
      {raw.isSuccess && !raw.data ? (
        <EmptyState
          title="Bu sayfanın yazıları henüz panele kaydedilmemiş"
          description="Sayfa şu an sitenin hazır metnini kullanıyor. Page Builder'da bu sayfayı açıp bir kez Kaydet'e basarsanız yazıları burada görünür."
        />
      ) : null}
      {draft
        ? groups.map((g) => (
            <Card key={g.title}>
              <CardBody className="space-y-3 p-3">
                <button
                  type="button"
                  onClick={() => toggleGroup(g.title)}
                  className="flex w-full items-center gap-2 text-left"
                  aria-expanded={openGroups.has(g.title)}
                >
                  <ChevronDown
                    className={cn('h-4 w-4 shrink-0 text-slate-400 transition', openGroups.has(g.title) && 'rotate-180')}
                  />
                  <h2 className="text-sm font-semibold text-slate-900">{g.title}</h2>
                  <span className="text-xs text-slate-400">{g.fields.length} yazı</span>
                </button>
                {openGroups.has(g.title) && g.fields.map((f) => (
                  <Field
                    key={f.path.join('.')}
                    label={f.label}
                    value={f.value}
                    rows={f.value.length > 70 || f.value.includes('\n') ? rowsFor(f.value, 2, 10) : undefined}
                    onChange={(v) => {
                      setDraft((d) => (d ? (setAtPath(d, f.path, v) as Record<string, unknown>) : d))
                      setDirty(true)
                    }}
                  />
                ))}
              </CardBody>
            </Card>
          ))
        : null}
      {draft ? (
        <SaveBar
          dirty={dirty}
          saving={saving}
          onSave={() => void save()}
          previewHref={page.path}
          hasBackup={Boolean(backup.data)}
          onRestoreBackup={() => {
            if (!backup.data) return
            setDraft(structuredClone(backup.data))
            setDirty(true)
            toast('Önceki kayıt yüklendi. Kaydet derseniz o hali yayınlanır.', 'success')
          }}
        />
      ) : null}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 4) Avukat Siteleri fiyatları                                                */
/* -------------------------------------------------------------------------- */

function AvukatPricesEditor() {
  const toast = useToastStore((s) => s.show)
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['page-content', AVUKAT_PRICES_KEY],
    queryFn: async () => normalizeAvukatPrices(await pageContentService.getRawByKey(AVUKAT_PRICES_KEY)),
  })
  const [draft, setDraft] = useState<Record<AvukatPackageId, { setup: string; yearly: string }> | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!query.data) return
    const d = {} as Record<AvukatPackageId, { setup: string; yearly: string }>
    for (const id of Object.keys(query.data) as AvukatPackageId[]) {
      d[id] = { setup: String(query.data[id].setup), yearly: String(query.data[id].yearly) }
    }
    setDraft(d)
  }, [query.data])

  if (query.isLoading || !draft) return <LoadingState label="Fiyatlar yükleniyor…" />

  const parsed = normalizeAvukatPrices(draft) as AvukatPrices
  const invalid = (Object.keys(draft) as AvukatPackageId[]).some((id) => {
    const s = Number(draft[id].setup.replace(',', '.'))
    const y = Number(draft[id].yearly.replace(',', '.'))
    return !(Number.isFinite(s) && s > 0 && Number.isFinite(y) && y > 0)
  })

  const save = async () => {
    setSaving(true)
    try {
      await pageContentService.updateByKey(AVUKAT_PRICES_KEY, parsed as unknown as Record<string, unknown>)
      toast('Fiyatlar kaydedildi', 'success')
      await queryClient.invalidateQueries({ queryKey: ['page-content', AVUKAT_PRICES_KEY] })
    } catch (err) {
      toast(getErrorMessage(err, 'Kaydedilemedi'), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardBody className="space-y-4 p-4">
        <div className="grid gap-4 md:grid-cols-3">
          {(Object.keys(AVUKAT_PACKAGE_LABELS) as AvukatPackageId[]).map((id) => (
            <div key={id} className="space-y-3 rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-semibold text-slate-900">{AVUKAT_PACKAGE_LABELS[id]}</p>
              <label className="block space-y-1">
                <span className="block text-xs font-medium text-slate-600">Kurulum ücreti (tek seferlik, TL)</span>
                <input
                  className={cn(fieldClass, 'h-10 py-0')}
                  inputMode="decimal"
                  value={draft[id].setup}
                  onChange={(e) => setDraft({ ...draft, [id]: { ...draft[id], setup: e.target.value } })}
                />
              </label>
              <label className="block space-y-1">
                <span className="block text-xs font-medium text-slate-600">Yıllık hizmet ücreti (TL)</span>
                <input
                  className={cn(fieldClass, 'h-10 py-0')}
                  inputMode="decimal"
                  value={draft[id].yearly}
                  onChange={(e) => setDraft({ ...draft, [id]: { ...draft[id], yearly: e.target.value } })}
                />
              </label>
              <p className="text-xs text-slate-500">
                Sitede: <strong>{formatAvukatTl(parsed[id].setup)}</strong> kurulum + {formatAvukatTl(parsed[id].yearly)} / yıl
              </p>
            </div>
          ))}
        </div>
        {invalid ? <p className="text-xs text-red-600">Her alana sıfırdan büyük bir sayı yazın (örnek: 7499).</p> : null}
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => void save()} disabled={saving || invalid}>
            <Save className="mr-1.5 h-4 w-4" />
            {saving ? 'Kaydediliyor…' : 'Fiyatları kaydet'}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              const d = {} as Record<AvukatPackageId, { setup: string; yearly: string }>
              for (const id of Object.keys(DEFAULT_AVUKAT_PRICES) as AvukatPackageId[]) {
                d[id] = { setup: String(DEFAULT_AVUKAT_PRICES[id].setup), yearly: String(DEFAULT_AVUKAT_PRICES[id].yearly) }
              }
              setDraft(d)
            }}
          >
            <RotateCcw className="mr-1.5 h-4 w-4" />
            İlk fiyatlara dön
          </Button>
          <a href={AVUKAT_SITELERI_PATH} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-brand-700 hover:underline">
            Sayfayı aç <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <p className="text-xs text-slate-500">
          Not: Avukat Siteleri programının kendi panelindeki paket fiyatları ayrıdır; fiyat değiştirdiğinizde orayı da güncelleyin.
        </p>
      </CardBody>
    </Card>
  )
}
