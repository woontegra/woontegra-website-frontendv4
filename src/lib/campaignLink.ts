import { publicApi } from '@/api/client'

/** Ödeme sayfasının kupon kutusunun okuduğu anahtar (CheckoutCouponBox ile aynı). */
const COUPON_STORAGE_KEY = 'woontegra.checkoutCouponCode'
const CAMPAIGN_STORAGE_KEY = 'woontegra.campaignLink'

export type PublicCampaignLink = {
  code: string
  name: string
  institutionName: string | null
  campaignType: string
  discountType: 'percent' | 'fixed_amount'
  discountValue: number
  endsAt: string | null
  products: { id: string; name: string; slug: string }[]
}

/** /k/KOD: Woontegra kampanya linki mi? Değilse null (Bilirkişi Hesap kampanyasıdır). */
export async function fetchCampaignLink(code: string): Promise<PublicCampaignLink | null> {
  try {
    const res = await publicApi.get<{ success?: boolean; data?: PublicCampaignLink }>(
      `/campaign-links/${encodeURIComponent(code)}`,
    )
    return res.data?.success && res.data.data ? res.data.data : null
  } catch {
    return null
  }
}

/** Kampanyayı bu tarayıcı oturumunda saklar: ödeme sayfası kodu kendiliğinden uygular, sitede bilgi şeridi görünür. */
export function rememberCampaignLink(c: PublicCampaignLink): void {
  try {
    sessionStorage.setItem(COUPON_STORAGE_KEY, c.code)
    sessionStorage.setItem(
      CAMPAIGN_STORAGE_KEY,
      JSON.stringify({
        code: c.code,
        institutionName: c.institutionName,
        name: c.name,
        discountType: c.discountType,
        discountValue: c.discountValue,
        products: c.products.map((p) => p.name),
      }),
    )
  } catch {
    /* tarayıcı depolamayı engellerse kod ödeme sayfasında elle yazılabilir */
  }
}

export type StoredCampaign = {
  code: string
  institutionName: string | null
  name: string
  discountType: 'percent' | 'fixed_amount'
  discountValue: number
  products: string[]
}

export function readStoredCampaign(): StoredCampaign | null {
  try {
    const raw = sessionStorage.getItem(CAMPAIGN_STORAGE_KEY)
    if (!raw) return null
    const c = JSON.parse(raw) as StoredCampaign
    // Kupon kutusundan kod silindiyse şerit de gösterilmez.
    if (sessionStorage.getItem(COUPON_STORAGE_KEY)?.toUpperCase() !== c.code) return null
    return c
  } catch {
    return null
  }
}

/** Linke tıklayanın gideceği sayfa: tek programsa o programın sayfası, değilse yazılımlar listesi. */
export function campaignLandingPath(c: PublicCampaignLink): string {
  if (c.products.length === 1 && c.products[0].slug) return `/yazilimlar/${c.products[0].slug}`
  return '/yazilimlar'
}
