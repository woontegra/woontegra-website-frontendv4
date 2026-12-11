import { useQuery } from '@tanstack/react-query'
import { pageContentService } from '@/services/pageContentService'

/** Avukat Siteleri paket fiyatları: panelde Site → Sayfalar → "Avukat Siteleri fiyatları" ile değişir. */
export const AVUKAT_PRICES_KEY = 'avukatSiteleriPrices'

export type AvukatPackageId = 'baslangic' | 'profesyonel' | 'kurumsal'

export type AvukatPackagePrice = { setup: number; yearly: number }

export type AvukatPrices = Record<AvukatPackageId, AvukatPackagePrice>

export const AVUKAT_PACKAGE_LABELS: Record<AvukatPackageId, string> = {
  baslangic: 'Başlangıç',
  profesyonel: 'Profesyonel',
  kurumsal: 'Kurumsal',
}

/** Panelde fiyat girilmemişse gösterilen fiyatlar (KDV dahil, TL). */
export const DEFAULT_AVUKAT_PRICES: AvukatPrices = {
  baslangic: { setup: 7499, yearly: 3000 },
  profesyonel: { setup: 9999, yearly: 3000 },
  kurumsal: { setup: 11999, yearly: 3000 },
}

function toAmount(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(String(value ?? '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : fallback
}

export function normalizeAvukatPrices(raw: unknown): AvukatPrices {
  const src = (raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}) as Record<string, unknown>
  const out = {} as AvukatPrices
  for (const id of Object.keys(DEFAULT_AVUKAT_PRICES) as AvukatPackageId[]) {
    const row = (src[id] && typeof src[id] === 'object' ? src[id] : {}) as Record<string, unknown>
    out[id] = {
      setup: toAmount(row.setup, DEFAULT_AVUKAT_PRICES[id].setup),
      yearly: toAmount(row.yearly, DEFAULT_AVUKAT_PRICES[id].yearly),
    }
  }
  return out
}

/** 7499 → "7.499,00 ₺" */
export function formatAvukatTl(amount: number): string {
  return `${amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`
}

export function useAvukatPrices() {
  const query = useQuery({
    queryKey: ['page-content', AVUKAT_PRICES_KEY],
    queryFn: async () => normalizeAvukatPrices(await pageContentService.getRawByKey(AVUKAT_PRICES_KEY)),
    staleTime: 60_000,
  })
  return query.data ?? DEFAULT_AVUKAT_PRICES
}
