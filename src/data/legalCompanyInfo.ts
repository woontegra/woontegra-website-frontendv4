export const LEGAL_COMPANY_PAGE_KEY = 'legalCompanyInfo'

export type LegalCompanyInfo = {
  companyName: string
  brandName: string
  email: string
  phone: string
  whatsapp: string
  website: string
  address: string
  city: string
  district: string
  taxOffice: string
  taxNumber: string
  mersisNumber: string
  kepAddress: string
  dataControllerRepresentative: string
  instagram: string
  facebook: string
  linkedin: string
  twitter: string
  pinterest: string
  youtube: string
  lastUpdated: string
}

export const defaultLegalCompanyInfo: LegalCompanyInfo = {
  companyName: 'Woontegra Teknoloji Yazılım ve Dijital Hizmetler Ltd. Şti.',
  brandName: 'Woontegra',
  email: 'info@woontegra.com',
  /** Şirket telefonu (sabit hat). */
  phone: '0252 606 06 50',
  /** WhatsApp hattı. */
  whatsapp: '0532 317 17 55',
  website: 'https://www.woontegra.com',
  address: 'İskele Mahallesi Bademli Caddesi 43/6 Datça-Muğla',
  city: 'Muğla',
  district: 'Datça',
  taxOffice: 'Datça Vergi Dairesi',
  taxNumber: '8141122110',
  mersisNumber: '0814112211000001',
  kepAddress: 'woontegrateknoloji@hs01.kep.tr',
  dataControllerRepresentative: '',
  instagram: 'https://www.instagram.com/woontegra_teknoloji/',
  facebook: 'https://www.facebook.com/woontegra',
  linkedin: 'https://www.linkedin.com/company/woontegra',
  twitter: 'https://x.com/woontegra',
  pinterest: 'https://tr.pinterest.com/0ei678dnhl2k9nvivv87o3oaoay1bs/',
  youtube: 'https://www.youtube.com/@woontegra_teknoloji',
  lastUpdated: '2026-11-27',
}

function pickString(value: string | undefined, fallback = ''): string {
  return value?.trim() || fallback
}

function resolveLegalPhone(partial?: string): string {
  const p = (partial ?? '').trim()
  const digits = p.replace(/\D/g, '')
  if (!p) return defaultLegalCompanyInfo.phone
  if (digits === '905315861755' || digits === '05315861755' || digits.endsWith('315861755')) {
    return defaultLegalCompanyInfo.phone
  }
  return p
}

export function mergeLegalCompanyInfo(partial?: Partial<LegalCompanyInfo> | null): LegalCompanyInfo {
  if (!partial) return { ...defaultLegalCompanyInfo }

  return {
    companyName: pickString(partial.companyName, defaultLegalCompanyInfo.companyName),
    brandName: pickString(partial.brandName, defaultLegalCompanyInfo.brandName),
    email: pickString(partial.email, defaultLegalCompanyInfo.email),
    phone: resolveLegalPhone(partial.phone),
    whatsapp: pickString(partial.whatsapp, defaultLegalCompanyInfo.whatsapp),
    website: pickString(partial.website, defaultLegalCompanyInfo.website),
    address: pickString(partial.address, defaultLegalCompanyInfo.address),
    city: pickString(partial.city, defaultLegalCompanyInfo.city),
    district: pickString(partial.district, defaultLegalCompanyInfo.district),
    taxOffice: pickString(partial.taxOffice, defaultLegalCompanyInfo.taxOffice),
    taxNumber: pickString(partial.taxNumber, defaultLegalCompanyInfo.taxNumber),
    mersisNumber: pickString(partial.mersisNumber, defaultLegalCompanyInfo.mersisNumber),
    kepAddress: pickString(partial.kepAddress, defaultLegalCompanyInfo.kepAddress),
    dataControllerRepresentative: pickString(partial.dataControllerRepresentative),
    instagram: pickString(partial.instagram, defaultLegalCompanyInfo.instagram),
    facebook: pickString(partial.facebook, defaultLegalCompanyInfo.facebook),
    linkedin: pickString(partial.linkedin, defaultLegalCompanyInfo.linkedin),
    twitter: pickString(partial.twitter, defaultLegalCompanyInfo.twitter),
    pinterest: pickString(partial.pinterest, defaultLegalCompanyInfo.pinterest),
    youtube: pickString(partial.youtube, defaultLegalCompanyInfo.youtube),
    lastUpdated: pickString(partial.lastUpdated, defaultLegalCompanyInfo.lastUpdated),
  }
}

export function formatLegalDate(value: string): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function formatCompanyAddress(info: LegalCompanyInfo): string {
  const parts = [info.address?.trim(), info.district?.trim(), info.city?.trim()].filter(Boolean)
  return parts.join(', ')
}
