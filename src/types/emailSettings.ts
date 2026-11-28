function str(value: unknown, fallback = ''): string {
  if (value === null || value === undefined) return fallback
  return String(value)
}

function bool(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value
  if (value === 'true') return true
  if (value === 'false') return false
  return fallback
}

export type SmtpSettings = {
  smtpHost: string
  smtpPort: string
  smtpSecure: boolean
  smtpUser: string
  smtpPasswordConfigured: boolean
  smtpPasswordPreview: string
  contactEmail: string
}

export const DEFAULT_SMTP_SETTINGS: SmtpSettings = {
  smtpHost: '',
  smtpPort: '587',
  smtpSecure: true,
  smtpUser: '',
  smtpPasswordConfigured: false,
  smtpPasswordPreview: '',
  contactEmail: '',
}

export type SmtpSettingsPatch = {
  smtpHost?: string
  smtpPort?: string
  smtpSecure?: boolean
  smtpUser?: string
  smtpPassword?: string
}

export type TestEmailPayload = {
  to?: string
  smtpHost: string
  smtpPort: string
  smtpSecure: boolean
  smtpUser: string
  smtpPassword: string
}

export function normalizeSmtpSettings(raw: unknown): SmtpSettings {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  return {
    smtpHost: str(o.smtpHost),
    smtpPort: str(o.smtpPort, '587') || '587',
    smtpSecure: bool(o.smtpSecure, true),
    smtpUser: str(o.smtpUser),
    smtpPasswordConfigured: bool(o.smtpPasswordConfigured),
    smtpPasswordPreview: str(o.smtpPasswordPreview),
    contactEmail: str(o.contactEmail),
  }
}

export type PostSalesEmailFlowItem = {
  id: string
  title: string
  description: string
  trigger: string
  backendRef: string
  active: boolean
}

export const POST_SALES_EMAIL_FLOW: PostSalesEmailFlowItem[] = [
  {
    id: 'order-bank-created',
    title: 'Havale/EFT siparişi verildi',
    description: 'Müşteriye banka hesap bilgilerini içeren bir e-posta gider.',
    trigger: '',
    backendRef: '',
    active: true,
  },
  {
    id: 'order-paytr-created',
    title: 'Kartla ödeme başlatıldı',
    description: 'Ayrı bir e-posta gitmez; müşteri doğrudan ödeme sayfasına geçer.',
    trigger: '',
    backendRef: '',
    active: false,
  },
  {
    id: 'payment-approved',
    title: 'Ödeme alındı: teslimat e-postası',
    description:
      'Ödeme tamamlanınca müşteriye ürüne erişim ya da indirme bilgilerini içeren e-posta gider. Lisanslı masaüstü ürünlerde lisans bilgisi lisans sistemi üzerinden gönderilir.',
    trigger: '',
    backendRef: '',
    active: true,
  },
  {
    id: 'bank-approved',
    title: 'Havale onaylandı',
    description: 'Siz havaleyi onayladığınızda müşteriye kısa bir onay e-postası gider; ardından teslimat e-postası gelir.',
    trigger: '',
    backendRef: '',
    active: true,
  },
  {
    id: 'payment-failed',
    title: 'Ödeme başarısız',
    description: 'Kartla ödeme başarısız olursa müşteriye e-posta gitmez; müşteri hatayı ödeme ekranında görür.',
    trigger: '',
    backendRef: '',
    active: false,
  },
  {
    id: 'contact-form',
    title: 'İletişim ve Teklif Al formları',
    description:
      'Gelen mesajlar size e-posta olarak gelir ve panelde Mesajlar sayfasına kaydedilir.',
    trigger: '',
    backendRef: '',
    active: true,
  },
]
