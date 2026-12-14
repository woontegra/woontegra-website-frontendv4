import { Gift } from 'lucide-react'
import { cn } from '@/lib/cn'

/** YILBASI27 kampanyası: 31.12.2026 23:59 (Türkiye saati) sonrasında kendiliğinden gizlenir. */
export const NEW_YEAR_COUPON_CODE = 'YILBASI27'
const NEW_YEAR_CAMPAIGN_END = Date.parse('2026-12-31T23:59:59+03:00')

export function isNewYearCampaignActive(now = Date.now()): boolean {
  return now <= NEW_YEAR_CAMPAIGN_END
}

type Props = {
  /** card: satış kartı içinde küçük kutu · banner: geniş şerit */
  variant?: 'card' | 'banner'
  /** Kutunun altına küçük not (örn. baro indirimiyle birleşmez). */
  note?: string
  className?: string
}

export function NewYearCampaignNote({ variant = 'card', note, className }: Props) {
  if (!isNewYearCampaignActive()) return null

  if (variant === 'banner') {
    return (
      <div
        className={cn(
          'flex flex-col gap-3 rounded-xl border border-rose-200 bg-gradient-to-r from-rose-50 to-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5',
          className,
        )}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-rose-600 text-white">
            <Gift className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="text-base font-extrabold text-rose-800 sm:text-lg">Yılbaşına özel %27 indirim</p>
            <p className="text-sm text-slate-700">
              Demonuzu deneyin, satın alırken ödeme sayfasında <strong className="tracking-wider">{NEW_YEAR_COUPON_CODE}</strong> kodunu
              yazın. Son gün: 31 Aralık.
            </p>
          </div>
        </div>
        <span className="self-start rounded-lg border-2 border-dashed border-rose-400 bg-white px-4 py-2 text-lg font-extrabold tracking-[0.15em] text-rose-700 sm:self-center">
          {NEW_YEAR_COUPON_CODE}
        </span>
      </div>
    )
  }

  return (
    <div className={cn('rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5', className)}>
      <p className="flex items-center gap-1.5 text-sm font-extrabold text-rose-800">
        <Gift className="h-4 w-4 shrink-0" aria-hidden />
        Yılbaşına özel %27 indirim
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-700">
        Ödeme sayfasında <strong className="tracking-wider text-rose-700">{NEW_YEAR_COUPON_CODE}</strong> kodunu yazın · Son gün: 31 Aralık
      </p>
      {note ? <p className="mt-1 text-[11px] leading-snug text-slate-500">{note}</p> : null}
    </div>
  )
}
