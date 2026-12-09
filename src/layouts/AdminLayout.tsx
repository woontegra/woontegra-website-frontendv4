import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import '@/admin.css'
import {
  Activity,
  Cloud,
  DollarSign,
  Download,
  FileText,
  ImageIcon,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  Package,
  Settings,
  ShoppingBag,
  Ticket,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'
import { AdminSidebarBadge } from '@/components/admin/AdminSidebarBadge'
import { useAdminSidebarBadges } from '@/hooks/useAdminSidebarBadges'
import { useAuthStore } from '@/store/authStore'
import { usePrivatePageMeta } from '@/hooks/usePageMeta'
import { cn } from '@/lib/cn'
import { getSidebarBadgeCount, type AdminSidebarBadgeKey } from '@/types/adminSidebarBadges'

type NavItem = {
  to: string
  label: string
  end?: boolean
  badgeKey?: AdminSidebarBadgeKey
}

type NavGroup = {
  title: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Panel',
    items: [{ to: '/admin', label: 'Dashboard', end: true }],
  },
  {
    title: 'Satış',
    items: [
      { to: '/admin/orders', label: 'Siparişler', badgeKey: 'ordersPending' },
      { to: '/admin/payments', label: 'Ödemeler', badgeKey: 'paymentsPending' },
      { to: '/admin/customers', label: 'Müşteriler' },
      { to: '/admin/mesajlar', label: 'Mesajlar' },
      { to: '/admin/demo-talepleri', label: 'Demo Talepleri' },
      { to: '/admin/e-posta', label: 'E-posta Kampanyaları' },
      { to: '/admin/ileti-onaylari', label: 'İleti Onayları' },
    ],
  },
  {
    title: 'Lisans & Erişim',
    items: [
      { to: '/admin/saas-subscriptions', label: 'SaaS Abonelikleri', end: true, badgeKey: 'saasExpiringSoon' },
      { to: '/admin/saas-subscriptions/new', label: 'Manuel Abonelik Oluştur' },
      { to: '/admin/licenses', label: 'Masaüstü Lisans Özetleri' },
    ],
  },
  {
    title: 'Katalog',
    items: [
      { to: '/admin/products', label: 'Ürünler / Yazılımlar' },
      { to: '/admin/download-stats', label: 'İndirme İstatistikleri' },
      { to: '/admin/media', label: 'Medya Kütüphanesi' },
    ],
  },
  {
    title: 'Pazarlama',
    items: [
      { to: '/admin/campaigns', label: 'Kampanyalar' },
      { to: '/admin/coupons', label: 'Kupon Kodları' },
      { to: '/admin/is-ortaklari', label: 'İş Ortakları' },
    ],
  },
  {
    title: 'Bilirkişi Hesap',
    items: [
      { to: '/admin/bh', label: 'Genel Bakış', end: true },
      { to: '/admin/bh/fiyatlandirma', label: 'Fiyatlandırma' },
      { to: '/admin/bh/kampanyalar', label: 'Kampanyalar' },
      { to: '/admin/bh/baro-performansi', label: 'Baro Performansı' },
      { to: '/admin/bh/siparisler', label: 'Siparişler' },
      { to: '/admin/bh/havale', label: 'Havale Ödemeleri' },
      { to: '/admin/bh/sozlesme-arsivi', label: 'Sözleşme Arşivi' },
    ],
  },
  {
    title: 'Site',
    items: [
      { to: '/admin/sayfalar', label: 'Sayfalar' },
      { to: '/admin/builder', label: 'Page Builder' },
      { to: '/admin/settings', label: 'Site Ayarları' },
      { to: '/admin/test-data-cleanup', label: 'Test Verisi Temizleme' },
    ],
  },
]

function groupIcon(label: string) {
  if (label === 'Siparişler') return ShoppingBag
  if (label === 'Ödemeler') return Wallet
  if (label === 'Müşteriler') return Users
  if (label.includes('SaaS')) return Cloud
  if (label.includes('İndirme')) return Download
  if (label.includes('Lisans')) return KeyRound
  if (label.includes('Ürün')) return Package
  if (label.includes('Medya')) return ImageIcon
  if (label.includes('Kampanya')) return Megaphone
  if (label.includes('Kupon')) return Ticket
  if (label.includes('Baro')) return TrendingUp
  if (label.includes('Havale') || label.includes('Ödeme')) return Wallet
  if (label.includes('Sözleşme') || label.includes('Demo')) return FileText
  if (label.includes('Sipariş')) return ShoppingBag
  if (label.includes('Fiyat')) return DollarSign
  if (label === 'Genel Bakış') return Activity
  if (label.includes('Builder')) return LayoutDashboard
  if (label.includes('Test Verisi')) return Trash2
  if (label.includes('Ayar')) return Settings
  return LayoutDashboard
}

function isNavActive(pathname: string, to: string, end?: boolean): boolean {
  if (end) return pathname === to
  return pathname === to || pathname.startsWith(`${to}/`)
}

export function AdminLayout() {
  usePrivatePageMeta('Woontegra Admin')
  const location = useLocation()
  const clearSession = useAuthStore((s) => s.clearAdminSession)
  const { data: badges } = useAdminSidebarBadges()

  // Panel sıkı görünüm: tüm ölçüler (yazı, boşluk, düğme) %12,5 küçülür. Page Builder önizlemesi sitedeki
  // gerçek boyutu göstermeli; orada uygulanmaz. Panelden çıkınca site normal boyuta döner.
  const isBuilder = location.pathname.startsWith('/admin/builder')
  useEffect(() => {
    if (isBuilder) return
    const root = document.documentElement
    const previous = root.style.fontSize
    root.style.fontSize = '14px'
    return () => {
      root.style.fontSize = previous
    }
  }, [isBuilder])

  return (
    <div className="admin-shell flex min-h-screen bg-slate-50">
      <aside className="sticky top-0 h-screen w-52 shrink-0 overflow-y-auto border-r border-slate-200 bg-white px-2.5 py-3">
        <p className="mb-3 px-2 text-sm font-bold text-slate-900">Woontegra Admin</p>
        <nav className="space-y-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-0.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isNavActive(location.pathname, item.to, item.end)
                  const Icon = groupIcon(item.label)
                  const badgeCount = item.badgeKey ? getSidebarBadgeCount(badges, item.badgeKey) : 0
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={cn(
                        'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] transition',
                        active
                          ? 'bg-emerald-50 font-medium text-emerald-800'
                          : 'text-slate-600 hover:bg-slate-50',
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0 opacity-70" />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.badgeKey ? <AdminSidebarBadge count={badgeCount} /> : null}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => {
            clearSession()
            window.location.assign('/admin/giris')
          }}
          className="mt-4 px-2.5 text-[13px] text-slate-500 hover:text-slate-800"
        >
          Çıkış
        </button>
      </aside>
      <div className="min-w-0 flex-1 px-4 py-4 xl:px-6">
        <Outlet />
      </div>
    </div>
  )
}
