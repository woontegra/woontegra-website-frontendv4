import { useEffect, useState } from 'react'
import { readStoredCampaign, type StoredCampaign } from '@/lib/campaignLink'

/** Kampanya linkiyle gelen ziyaretçiye, indirimin ödeme sayfasında uygulanacağını gösteren ince şerit. */
export function CampaignNoticeBar() {
  const [c, setC] = useState<StoredCampaign | null>(null)
  useEffect(() => {
    const update = () => setC(readStoredCampaign())
    update()
    window.addEventListener('focus', update)
    window.addEventListener('woontegra-campaign', update)
    return () => {
      window.removeEventListener('focus', update)
      window.removeEventListener('woontegra-campaign', update)
    }
  }, [])
  if (!c) return null
  const amount = c.discountType === 'percent' ? `%${c.discountValue}` : `${c.discountValue.toLocaleString('tr-TR')} ₺`
  const who = c.institutionName ? `${c.institutionName} üyelerine özel ` : ''
  const what = c.products.length ? ` (${c.products.join(', ')})` : ''
  return (
    <div className="bg-emerald-700 px-4 py-2 text-center text-sm text-white">
      {who}
      <strong>{amount} indirim</strong>
      {what} ödeme sayfasında kendiliğinden uygulanacak.
    </div>
  )
}
