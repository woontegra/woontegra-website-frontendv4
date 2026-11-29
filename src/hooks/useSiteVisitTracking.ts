import { useEffect } from 'react'
import { publicApi } from '@/api/client'

const HEARTBEAT_MS = 60_000

function send(path: string, heartbeat: boolean) {
  if (typeof navigator !== 'undefined' && navigator.webdriver) return
  void publicApi.post('/public/visit', { path, heartbeat }).catch(() => undefined)
}

/**
 * Panel ana sayfasındaki "Bugün ziyaretçi" ve "Şu an sitede" sayıları için sayfa görüntülemesini bildirir.
 * Çerez kullanmaz, kişisel veri göndermez; sekme açıkken dakikada bir "hâlâ buradayım" sinyali yollar.
 */
export function useSiteVisitTracking(pathname: string) {
  useEffect(() => {
    send(pathname, false)
  }, [pathname])

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') send(window.location.pathname, true)
    }, HEARTBEAT_MS)
    return () => window.clearInterval(id)
  }, [])
}
