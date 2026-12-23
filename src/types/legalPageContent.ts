import {
  defaultLegalAcikRizaPage,
  defaultLegalCookiePage,
  defaultLegalDpaPage,
  defaultLegalKvkkPage,
  defaultLegalPartnerPage,
  defaultLegalPrivacyPage,
  defaultLegalRefundPage,
  defaultLegalRetentionPage,
  defaultLegalSubprocessorsPage,
  defaultLegalTermsPage,
} from '@/data/legalPageDefaults'

export const LEGAL_PAGE_KEYS = {
  kvkk: 'legalKvkkPage',
  privacy: 'legalPrivacyPage',
  cookie: 'legalCookiePage',
  refund: 'legalRefundPage',
  consent: 'legalConsentPage',
  terms: 'legalTermsPage',
  subprocessors: 'legalSubprocessorsPage',
  dpa: 'legalDpaPage',
  retention: 'legalRetentionPage',
  partner: 'legalPartnerPage',
} as const

export type LegalPageKey = (typeof LEGAL_PAGE_KEYS)[keyof typeof LEGAL_PAGE_KEYS]

export type LegalSectionKind =
  | 'default'
  | 'company-details'
  | 'cookie-inventory-category'
  | 'cookie-inventory-all'
  | 'cookie-preferences'

export type LegalPageSection = {
  id: string
  title: string
  body: string
  order: number
  active: boolean
  listItems?: string[]
  kind?: LegalSectionKind
  cookieCategory?: 'necessary' | 'analytics' | 'marketing' | 'functional'
}

export type LegalPageContent = {
  enabled: boolean
  title: string
  description: string
  updatedAtLabel: string
  sections: LegalPageSection[]
  seoTitle: string
  seoDescription: string
}

export type LegalPageDefinition = {
  key: LegalPageKey
  label: string
  path: string
  defaults: LegalPageContent
  loadCookies?: boolean
  showCompanyRepresentative?: boolean
}

const refundPlaceholder = defaultLegalRefundPage

export const LEGAL_PAGE_DEFINITIONS: LegalPageDefinition[] = [
  {
    key: LEGAL_PAGE_KEYS.kvkk,
    label: 'KVKK Aydınlatma Metni',
    path: '/kvkk-aydinlatma-metni',
    defaults: defaultLegalKvkkPage,
  },
  {
    key: LEGAL_PAGE_KEYS.privacy,
    label: 'Gizlilik Politikası',
    path: '/gizlilik-politikasi',
    defaults: defaultLegalPrivacyPage,
  },
  {
    key: LEGAL_PAGE_KEYS.cookie,
    label: 'Çerez Politikası',
    path: '/cerez-politikasi',
    defaults: defaultLegalCookiePage,
    loadCookies: true,
  },
  {
    key: LEGAL_PAGE_KEYS.refund,
    label: 'İade ve İptal Koşulları',
    path: '/iade-iptal-kosullari',
    defaults: refundPlaceholder,
  },
  {
    key: LEGAL_PAGE_KEYS.consent,
    label: 'Açık Rıza Metni',
    path: '/acik-riza-metni',
    defaults: defaultLegalAcikRizaPage,
    showCompanyRepresentative: false,
  },
  {
    key: LEGAL_PAGE_KEYS.terms,
    label: 'Kullanım Şartları',
    path: '/kullanim-sartlari',
    defaults: defaultLegalTermsPage,
    showCompanyRepresentative: false,
  },
  {
    key: LEGAL_PAGE_KEYS.subprocessors,
    label: 'Alt Veri İşleyenler',
    path: '/alt-veri-isleyenler',
    defaults: defaultLegalSubprocessorsPage,
    showCompanyRepresentative: false,
  },
  {
    key: LEGAL_PAGE_KEYS.dpa,
    label: 'Kişisel Veri İşleme Eki',
    path: '/kisisel-veri-isleme-eki',
    defaults: defaultLegalDpaPage,
    showCompanyRepresentative: false,
  },
  {
    key: LEGAL_PAGE_KEYS.retention,
    label: 'Saklama ve İmha Politikası',
    path: '/saklama-ve-imha-politikasi',
    defaults: defaultLegalRetentionPage,
  },
  {
    key: LEGAL_PAGE_KEYS.partner,
    label: 'İş Ortağı Sözleşmesi',
    path: '/is-ortagi-sozlesmesi',
    defaults: defaultLegalPartnerPage,
    showCompanyRepresentative: false,
  },
]

function parseBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (value === 'true') return true
  if (value === 'false') return false
  return fallback
}

function normalizeSection(section: Partial<LegalPageSection>, index: number, fallback?: LegalPageSection): LegalPageSection {
  const base = fallback ?? {
    id: `section-${index + 1}`,
    title: '',
    body: '',
    order: index,
    active: true,
    kind: 'default' as const,
  }

  return {
    id: section.id?.trim() || base.id,
    title: section.title?.trim() || base.title,
    body: typeof section.body === 'string' ? section.body : base.body,
    order: typeof section.order === 'number' ? section.order : index,
    active: parseBoolean(section.active, base.active),
    listItems: Array.isArray(section.listItems)
      ? section.listItems.map((item) => String(item).trim()).filter(Boolean)
      : base.listItems,
    kind: section.kind ?? base.kind ?? 'default',
    cookieCategory: section.cookieCategory ?? base.cookieCategory,
  }
}

export function mergeLegalPageContent(
  defaults: LegalPageContent,
  partial?: Partial<LegalPageContent> | null,
): LegalPageContent {
  if (!partial) return structuredClone(defaults)

  const fallbackSections = defaults.sections
  const incomingSections = Array.isArray(partial.sections) ? partial.sections : fallbackSections

  const sections = incomingSections
    // Varsayılan bölüm sıra numarasıyla değil kimliğiyle eşleşir; panelden eklenen yeni bölüm başka bölümün maddelerini almaz.
    .map((section, index) =>
      normalizeSection(
        section,
        index,
        fallbackSections.find((f) => section.id && f.id === section.id) ?? (section.id ? undefined : fallbackSections[index]),
      ),
    )
    .sort((a, b) => a.order - b.order)
    .map((section, index) => ({ ...section, order: index }))

  return {
    enabled: parseBoolean(partial.enabled, defaults.enabled),
    title: partial.title?.trim() || defaults.title,
    description: partial.description?.trim() || defaults.description,
    updatedAtLabel: partial.updatedAtLabel?.trim() || defaults.updatedAtLabel,
    sections: sections.length ? sections : structuredClone(defaults.sections),
    seoTitle: partial.seoTitle?.trim() || defaults.seoTitle,
    seoDescription: partial.seoDescription?.trim() || defaults.seoDescription,
  }
}

export function normalizeLegalPageContent(raw: unknown, defaults: LegalPageContent): LegalPageContent {
  if (!raw || typeof raw !== 'object') return structuredClone(defaults)
  return mergeLegalPageContent(defaults, raw as Partial<LegalPageContent>)
}

export function activeSections(content: LegalPageContent): LegalPageSection[] {
  return content.sections.filter(
    (s) => s.active && (s.title.trim() || s.body.trim() || (s.listItems?.length ?? 0) > 0),
  )
}

export const activeLegalSections = activeSections

export function legalTocFromSections(sections: LegalPageSection[]) {
  return sections.map((section) => ({ id: section.id, label: section.title }))
}

export const LEGAL_KVKK_PAGE_KEY = LEGAL_PAGE_KEYS.kvkk
export const LEGAL_PRIVACY_PAGE_KEY = LEGAL_PAGE_KEYS.privacy
export const LEGAL_COOKIE_PAGE_KEY = LEGAL_PAGE_KEYS.cookie
export const LEGAL_CONSENT_PAGE_KEY = LEGAL_PAGE_KEYS.consent
export const LEGAL_TERMS_PAGE_KEY = LEGAL_PAGE_KEYS.terms
export const LEGAL_SUBPROCESSORS_PAGE_KEY = LEGAL_PAGE_KEYS.subprocessors
export const LEGAL_DPA_PAGE_KEY = LEGAL_PAGE_KEYS.dpa
export const LEGAL_RETENTION_PAGE_KEY = LEGAL_PAGE_KEYS.retention
export const LEGAL_PARTNER_PAGE_KEY = LEGAL_PAGE_KEYS.partner

export function isPlaceholderOnlyContent(content: LegalPageContent): boolean {
  const active = activeSections(content)
  return active.length === 1 && active[0]?.id === 'admin-note'
}

export function sectionBodyHtml(section: LegalPageSection): string {
  const parts: string[] = []
  if (section.body?.trim()) {
    parts.push(section.body.trim().replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br />'))
  }
  if (section.listItems?.length) {
    parts.push(`<ul>${section.listItems.map((item) => `<li>${item}</li>`).join('')}</ul>`)
  }
  return parts.join('')
}
