import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { publicApi, getErrorMessage } from '@/api/client'
import { PageShell } from '@/components/public/PageShell'
import { Button } from '@/components/ui/Button'
import { usePageMeta } from '@/hooks/usePageMeta'

function decodeEmail(e: string): string {
  try {
    const b64 = e.replace(/-/g, '+').replace(/_/g, '/')
    const bin = atob(b64 + '==='.slice((b64.length + 3) % 4))
    return new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)))
  } catch {
    return ''
  }
}

export function UnsubscribePage() {
  usePageMeta({
    title: 'Abonelikten çık | Woontegra',
    description: 'Woontegra kampanya e-postalarından çıkın.',
    canonicalPath: '/abonelikten-cik',
  })
  const [params] = useSearchParams()
  const e = params.get('e') ?? ''
  const t = params.get('t') ?? ''
  const email = decodeEmail(e)
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [error, setError] = useState('')

  const submit = async () => {
    setState('busy')
    try {
      await publicApi.post('/public/unsubscribe', { e, t })
      setState('done')
    } catch (err) {
      setError(getErrorMessage(err, 'İşlem yapılamadı'))
      setState('error')
    }
  }

  return (
    <PageShell
      breadcrumbs={[{ label: 'Ana Sayfa', href: '/' }, { label: 'Abonelikten çık' }]}
      title="Abonelikten çık"
      description="Woontegra kampanya ve duyuru e-postalarını almak istemiyorsanız buradan çıkabilirsiniz."
      maxWidth="6xl"
    >
      <div className="max-w-xl space-y-4 text-slate-700">
        {!e || !t || !email ? (
          <p>
            Bağlantı eksik ya da hatalı. Lütfen e-postadaki bağlantıyı yeniden açın ya da{' '}
            <a href="mailto:info@woontegra.com" className="font-medium text-emerald-700 hover:underline">
              info@woontegra.com
            </a>{' '}
            adresine yazın.
          </p>
        ) : state === 'done' ? (
          <p>
            <strong>{email}</strong> adresi listeden çıkarıldı. Bundan sonra kampanya e-postası gönderilmeyecek. Satın aldığınız
            ürünle ilgili zorunlu bilgilendirmeler (fatura, lisans vb.) gelmeye devam eder.
          </p>
        ) : (
          <>
            <p>
              <strong>{email}</strong> adresine kampanya, indirim ve duyuru e-postası gönderilmesin mi?
            </p>
            {state === 'error' ? <p className="text-sm text-red-600">{error}</p> : null}
            <Button onClick={() => void submit()} disabled={state === 'busy'}>
              {state === 'busy' ? 'İşleniyor…' : 'Evet, abonelikten çık'}
            </Button>
            <p className="text-sm">
              <Link to="/" className="text-emerald-700 hover:underline">
                Vazgeç, ana sayfaya dön
              </Link>
            </p>
          </>
        )}
      </div>
    </PageShell>
  )
}
