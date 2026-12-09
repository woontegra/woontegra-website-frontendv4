import { publicApi } from '@/api/client'

/** Ticari elektronik ileti onay metni (6563 s. Kanun; izin kaydına bu metin aynen yazılır). */
export const MARKETING_CONSENT_TEXT =
  "Woontegra'nın ürün ve hizmetlerine ilişkin kampanya, indirim, tanıtım ve duyurular için tarafıma telefonla arama, SMS ve e-posta yoluyla ticari elektronik ileti gönderilmesine onay veriyorum. Bu onayı dilediğim zaman ücretsiz ve gerekçe göstermeden geri alabilirim. (Demonuz bitmeden size özel %20 indirim kodu da bu yolla gelir.)"

/** İzin verildiyse kaydeder. Hata olursa sessizce geçer; asıl işlemi bozmaz. */
export function saveMarketingConsent(email: string, source: string, granted: boolean): void {
  if (!granted) return
  const e = email.trim().toLowerCase()
  if (!e.includes('@')) return
  void publicApi
    .post('/public/marketing-consent', { email: e, source, consentText: MARKETING_CONSENT_TEXT })
    .catch(() => undefined)
}

type Props = {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  className?: string
}

export function MarketingConsentCheckbox({ checked, onChange, disabled, className }: Props) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 text-xs italic leading-snug text-slate-600 ${className ?? ''}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
      />
      <span>
        {MARKETING_CONSENT_TEXT} <span className="text-slate-500">(İsteğe bağlı)</span>
      </span>
    </label>
  )
}
