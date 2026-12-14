import { useEffect, useState } from 'react'
import { NewYearCampaignNote } from '@/components/public/NewYearCampaignNote'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import { KoopPlusDemoModal } from '@/components/public/koopplus/KoopPlusDemoModal'
import { BilirkisiDemoRequestModal } from '@/components/public/product/BilirkisiDemoRequestModal'
import { MkSaasDemoRequestModal } from '@/components/public/product/MkSaasDemoRequestModal'
import { AVUKAT_WHATSAPP_HREF } from '@/data/avukatSiteleriProduct'
import { SOFTWARE_SHOWCASE_ITEMS } from '@/data/softwareShowcase'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cn } from '@/lib/cn'

/**
 * Tüm programlar için demo talep sayfası: /demo
 * Doğrudan bağlantılar formu açık getirir: /demo/bilirkisi-hesap, /demo/muvekkil-kasa-defteri, /demo/koopplus
 * Formlar ürün sayfalarındaki mevcut demo formlarının aynısıdır.
 */

type DemoProduct = 'bilirkisi-hesap' | 'muvekkil-kasa-defteri' | 'koopplus'

const SHELL = 'mx-auto max-w-6xl px-4 sm:px-6 lg:px-8'

const CARDS: {
  id: DemoProduct | 'aktuerya'
  badge: string
  name: string
  text: string
  audience: string
  badgeClass: string
  audienceClass: string
  buttonClass: string
  soon?: boolean
}[] = [
  {
    id: 'bilirkisi-hesap',
    badge: 'BH',
    name: 'Bilirkişi Hesap',
    text: 'İşçilik alacakları hesaplama: kıdem, ihbar, fazla mesai, yıllık izin ve 50’den fazla modül.',
    audience: 'Bilirkişiler ve avukatlar için',
    badgeClass: 'bg-sky-100 text-sky-700',
    audienceClass: 'text-sky-700',
    buttonClass: 'bg-sky-600 hover:bg-sky-700',
  },
  {
    id: 'muvekkil-kasa-defteri',
    badge: 'MK',
    name: 'Müvekkil Kasa Defteri',
    text: 'Müvekkil tahsilatları, masraflar ve taksitler tek yerde; WhatsApp hatırlatmalarıyla.',
    audience: 'Avukatlar ve hukuk büroları için',
    badgeClass: 'bg-emerald-100 text-emerald-700',
    audienceClass: 'text-emerald-700',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-700',
  },
  {
    id: 'koopplus',
    badge: 'KP',
    name: 'KoopPlus',
    text: 'Kooperatif aidatları, ortak hesapları ve tahsilat takibi tek merkezde.',
    audience: 'Kooperatif yönetimleri için',
    badgeClass: 'bg-blue-100 text-blue-700',
    audienceClass: 'text-blue-700',
    buttonClass: 'bg-blue-600 hover:bg-blue-700',
  },
  {
    id: 'aktuerya',
    badge: 'AK',
    name: 'Aktüerya Hesaplama',
    text: 'Aktüeryal tazminat hesaplamaları tek platformda.',
    audience: 'Çok yakında',
    badgeClass: 'bg-slate-200 text-slate-600',
    audienceClass: 'text-slate-500',
    buttonClass: '',
    soon: true,
  },
]

/** Ürünün sitedeki gerçek logosu (Yazılımlar sayfasındakiyle aynı). */
function ProductLogo({ title, fallback, fallbackClass }: { title: string; fallback: string; fallbackClass: string }) {
  const item = SOFTWARE_SHOWCASE_ITEMS.find((i) => i.title === title)
  if (item?.logoSrc) {
    return (
      <span
        className={cn(
          'flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl',
          item.logoFlush ? '' : 'border border-slate-200 bg-white p-1.5',
        )}
      >
        <img src={item.logoSrc} alt="" className="h-full w-full object-contain" />
      </span>
    )
  }
  return (
    <span className={cn('flex h-14 w-14 items-center justify-center rounded-xl text-sm font-extrabold', fallbackClass)}>
      {fallback}
    </span>
  )
}

function toDemoProduct(value: string | undefined): DemoProduct | null {
  return value === 'bilirkisi-hesap' || value === 'muvekkil-kasa-defteri' || value === 'koopplus' ? value : null
}

export function DemoRequestPage() {
  const { product } = useParams<{ product?: string }>()
  const navigate = useNavigate()
  const [open, setOpen] = useState<DemoProduct | null>(() => toDemoProduct(product))

  useEffect(() => {
    setOpen(toDemoProduct(product))
  }, [product])

  usePageMeta({
    title: 'Ücretsiz Demo | Woontegra',
    description:
      'Bilirkişi Hesap, Müvekkil Kasa Defteri ve KoopPlus programlarını ücretsiz deneyin. Kredi kartı gerekmez, demo hesabınız hemen açılır.',
    canonicalPath: '/demo',
  })

  const close = () => {
    setOpen(null)
    if (product) navigate('/demo', { replace: true })
  }

  return (
    <div className="bg-white text-slate-900">
      <section className="bg-[#14532d] text-white">
        <div className={`${SHELL} py-12 sm:py-14`}>
          <p className="text-xs font-bold tracking-[0.15em] text-emerald-300">ÜCRETSİZ DENEME</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">Programlarımızı ücretsiz deneyin</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-emerald-50/90 sm:text-lg">
            Denemek istediğiniz programı seçin, kısa formu doldurun. Demo hesabınız hemen açılır; kredi kartı istenmez.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-emerald-100">
            {['Kredi kartı gerekmez', 'Kurulum yok, tarayıcıdan çalışır', 'Demo verileriniz satın alınca korunur'].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check className="h-4 w-4" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${SHELL} py-10 sm:py-12`}>
        <NewYearCampaignNote variant="banner" className="mb-8" />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CARDS.map((card) => (
            <li
              key={card.id}
              className={cn(
                'flex flex-col gap-3 rounded-xl border p-6',
                card.soon ? 'border-dashed border-slate-300 bg-slate-50' : 'border-slate-200 bg-white',
              )}
            >
              <ProductLogo title={card.name} fallback={card.badge} fallbackClass={card.badgeClass} />
              <h2 className={cn('text-xl font-extrabold', card.soon && 'text-slate-700')}>{card.name}</h2>
              <p className={cn('flex-1 text-sm leading-relaxed', card.soon ? 'text-slate-500' : 'text-slate-600')}>{card.text}</p>
              <p className={cn('text-sm font-semibold', card.audienceClass)}>{card.audience}</p>
              {card.soon ? (
                <span className="flex min-h-11 items-center justify-center rounded-lg bg-slate-200 text-sm font-bold text-slate-500">
                  Yakında
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setOpen(card.id as DemoProduct)}
                  className={cn('min-h-11 rounded-lg text-sm font-bold text-white transition', card.buttonClass)}
                >
                  Demo Talep Et
                </button>
              )}
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col gap-4 rounded-xl bg-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <ProductLogo title="Avukat Siteleri" fallback="AS" fallbackClass="bg-indigo-100 text-indigo-700" />
            <div>
            <p className="font-bold">Avukat Siteleri</p>
            <p className="mt-1 text-sm text-slate-600">
              Büronuza özel web sitesi için demo yerine sizi arayıp temaları birlikte inceliyoruz.
            </p>
            </div>
          </div>
          <a
            href={AVUKAT_WHATSAPP_HREF}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-bold text-slate-900 hover:bg-slate-50"
          >
            Bizimle iletişime geçin
          </a>
        </div>
      </section>

      <section className={`${SHELL} pb-14`}>
        <h2 className="text-xl font-extrabold sm:text-2xl">Nasıl çalışır?</h2>
        <ol className="mt-4 grid gap-5 sm:grid-cols-3">
          {[
            ['1. Programı seçin', 'Yukarıdan denemek istediğiniz programın düğmesine basın.'],
            ['2. Formu doldurun', 'Ad, e-posta ve telefon yeterli; birkaç saniye sürer.'],
            ['3. Hemen kullanmaya başlayın', 'Giriş bilgileriniz e-postanıza gelir, demo süresince ücretsiz kullanırsınız.'],
          ].map(([title, text]) => (
            <li key={title} className="text-sm leading-relaxed text-slate-600">
              <p className="mb-1 font-bold text-slate-900">{title}</p>
              {text}
            </li>
          ))}
        </ol>
        <p className="mt-8 text-sm text-slate-500">
          Programları önce incelemek isterseniz <Link to="/yazilimlar" className="font-medium text-emerald-700 hover:underline">Yazılımlar</Link> sayfasına göz atabilirsiniz.
        </p>
      </section>

      <BilirkisiDemoRequestModal open={open === 'bilirkisi-hesap'} onClose={close} />
      <MkSaasDemoRequestModal open={open === 'muvekkil-kasa-defteri'} onClose={close} />
      <KoopPlusDemoModal open={open === 'koopplus'} onClose={close} />
    </div>
  )
}
