import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, Outlet, useParams } from 'react-router-dom'
import { AdminGuard } from '@/app/guards/AdminGuard'
import { CustomerGuard } from '@/app/guards/CustomerGuard'
import { AppRouteErrorBoundary } from '@/components/common/AppRouteErrorBoundary'
import { LazyChunkErrorBoundary } from '@/components/common/LazyChunkErrorBoundary'
import { AppToast } from '@/components/ui/AppToast'
import { ScrollToTop } from '@/components/common/ScrollToTop'
import { clearChunkReloadAttemptFlag } from '@/lib/chunkLoadError'
import { SiteLayout } from '@/layouts/SiteLayout'
import { PartnerLayout } from '@/layouts/PartnerLayout'
import { PublicRouteSkeleton } from '@/components/public/PublicRouteSkeleton'
import { HomePage } from '@/pages/public/HomePage'

/** Landing is eager — avoids Suspense blank main while HomePage chunk downloads after createRoot wipes prerender. */
const AboutPage = lazy(() => import('@/pages/public/AboutPage').then((m) => ({ default: m.AboutPage })))
const ServicesPage = lazy(() => import('@/pages/public/ServicesPage').then((m) => ({ default: m.ServicesPage })))
const ServiceDetailPage = lazy(() =>
  import('@/pages/public/ServiceDetailPage').then((m) => ({ default: m.ServiceDetailPage })),
)
const SolutionsPage = lazy(() => import('@/pages/public/SolutionsPage').then((m) => ({ default: m.SolutionsPage })))
const SolutionDetailPage = lazy(() =>
  import('@/pages/public/SolutionDetailPage').then((m) => ({ default: m.SolutionDetailPage })),
)
const SoftwareListPage = lazy(() =>
  import('@/pages/public/SoftwareListPage').then((m) => ({ default: m.SoftwareListPage })),
)
const SoftwareDetailPage = lazy(() =>
  import('@/pages/public/SoftwareDetailPage').then((m) => ({ default: m.SoftwareDetailPage })),
)
const BilirkisiCheckoutPage = lazy(() =>
  import('@/pages/public/BilirkisiCheckoutPage').then((m) => ({ default: m.BilirkisiCheckoutPage })),
)
const BhModulesIndexPage = lazy(() =>
  import('@/pages/public/BhModulesIndexPage').then((m) => ({ default: m.BhModulesIndexPage })),
)
const BhModuleDetailPage = lazy(() =>
  import('@/pages/public/BhModuleDetailPage').then((m) => ({ default: m.BhModuleDetailPage })),
)
const BilirkisiCampaignRedirectPage = lazy(() =>
  import('@/pages/public/BilirkisiCampaignRedirectPage').then((m) => ({
    default: m.BilirkisiCampaignRedirectPage,
  })),
)
const MuvekkilKasaComparePage = lazy(() =>
  import('@/pages/public/MuvekkilKasaComparePage').then((m) => ({ default: m.MuvekkilKasaComparePage })),
)
const KoopPlusProductPage = lazy(() =>
  import('@/pages/public/KoopPlusProductPage').then((m) => ({ default: m.KoopPlusProductPage })),
)
const AktueryaProductPage = lazy(() =>
  import('@/pages/public/AktueryaProductPage').then((m) => ({ default: m.AktueryaProductPage })),
)
const AvukatSiteleriPage = lazy(() =>
  import('@/pages/public/AvukatSiteleriPage').then((m) => ({ default: m.AvukatSiteleriPage })),
)
const KoopPlusLegacyPathRedirect = lazy(() =>
  import('@/pages/public/KoopPlusProductPage').then((m) => ({ default: m.KoopPlusLegacyPathRedirect })),
)
const AffiliateReferralRedirectPage = lazy(() =>
  import('@/pages/public/AffiliateReferralRedirectPage').then((m) => ({
    default: m.AffiliateReferralRedirectPage,
  })),
)
const PartnerAuthPage = lazy(() =>
  import('@/pages/public/PartnerAuthPage').then((m) => ({ default: m.PartnerAuthPage })),
)
const PartnerPortalPage = lazy(() =>
  import('@/pages/public/PartnerPortalPage').then((m) => ({ default: m.PartnerPortalPage })),
)
const BlogListPage = lazy(() => import('@/pages/public/BlogListPage').then((m) => ({ default: m.BlogListPage })))
const BlogDetailPage = lazy(() => import('@/pages/public/BlogDetailPage').then((m) => ({ default: m.BlogDetailPage })))
const ContactPage = lazy(() => import('@/pages/public/ContactPage').then((m) => ({ default: m.ContactPage })))
const DataDeletionRequestPage = lazy(() =>
  import('@/pages/public/DataDeletionRequestPage').then((m) => ({ default: m.DataDeletionRequestPage })),
)
const QuotePage = lazy(() => import('@/pages/public/QuotePage').then((m) => ({ default: m.QuotePage })))
const CartPage = lazy(() => import('@/pages/public/CartPage').then((m) => ({ default: m.CartPage })))
const CheckoutPage = lazy(() => import('@/pages/public/CheckoutPage').then((m) => ({ default: m.CheckoutPage })))
const PaymentSuccessPage = lazy(() =>
  import('@/pages/public/PaymentSuccessPage').then((m) => ({ default: m.PaymentSuccessPage })),
)
const PaymentFailPage = lazy(() =>
  import('@/pages/public/PaymentFailPage').then((m) => ({ default: m.PaymentFailPage })),
)
const LegalDocumentPage = lazy(() =>
  import('@/pages/public/LegalDocumentPage').then((m) => ({ default: m.LegalDocumentPage })),
)
const LegalTypeDocumentPage = lazy(() =>
  import('@/pages/public/LegalDocumentPage').then((m) => ({ default: m.LegalTypeDocumentPage })),
)
const MesafeliSatisSozlesmesiPage = lazy(() =>
  import('@/pages/public/LegalDocumentPage').then((m) => ({ default: m.MesafeliSatisSozlesmesiPage })),
)
const OnBilgilendirmeFormuPage = lazy(() =>
  import('@/pages/public/LegalDocumentPage').then((m) => ({ default: m.OnBilgilendirmeFormuPage })),
)
const KvkkPage = lazy(() => import('@/pages/public/LegalPublicPages').then((m) => ({ default: m.KvkkPage })))
const PrivacyPage = lazy(() => import('@/pages/public/LegalPublicPages').then((m) => ({ default: m.PrivacyPage })))
const AltVeriIsleyenlerPage = lazy(() =>
  import('@/pages/public/LegalPublicPages').then((m) => ({ default: m.AltVeriIsleyenlerPage })),
)
const KisiselVeriIslemeEkiPage = lazy(() =>
  import('@/pages/public/LegalPublicPages').then((m) => ({ default: m.KisiselVeriIslemeEkiPage })),
)
const SaklamaImhaPolitikasiPage = lazy(() =>
  import('@/pages/public/LegalPublicPages').then((m) => ({ default: m.SaklamaImhaPolitikasiPage })),
)
const IsOrtagiSozlesmesiPage = lazy(() =>
  import('@/pages/public/LegalPublicPages').then((m) => ({ default: m.IsOrtagiSozlesmesiPage })),
)
const CookiePolicyPage = lazy(() =>
  import('@/pages/public/LegalPublicPages').then((m) => ({ default: m.CookiePolicyPage })),
)
const AcikRizaMetniPage = lazy(() =>
  import('@/pages/public/LegalPublicPages').then((m) => ({ default: m.AcikRizaMetniPage })),
)
const KullanimSartlariPage = lazy(() =>
  import('@/pages/public/LegalPublicPages').then((m) => ({ default: m.KullanimSartlariPage })),
)
const RefundPolicyPage = lazy(() =>
  import('@/pages/public/LegalPublicPages').then((m) => ({ default: m.RefundPolicyPage })),
)
const NotFoundPage = lazy(() => import('@/pages/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage })))
const AdminLayout = lazy(() => import('@/layouts/AdminLayout').then((m) => ({ default: m.AdminLayout })))
const AccountLayout = lazy(() => import('@/layouts/AccountLayout').then((m) => ({ default: m.AccountLayout })))
const LoginPage = lazy(() => import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })))
const CustomerLoginPage = lazy(() =>
  import('@/pages/account/CustomerLoginPage').then((m) => ({ default: m.CustomerLoginPage })),
)
const CustomerRegisterPage = lazy(() =>
  import('@/pages/account/CustomerRegisterPage').then((m) => ({ default: m.CustomerRegisterPage })),
)
const ForgotPasswordPage = lazy(() =>
  import('@/pages/account/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
)
const ResetPasswordPage = lazy(() =>
  import('@/pages/account/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
)
const AccountDashboardPage = lazy(() =>
  import('@/pages/account/AccountDashboardPage').then((m) => ({ default: m.AccountDashboardPage })),
)
const AccountOrdersPage = lazy(() =>
  import('@/pages/account/AccountOrdersPage').then((m) => ({ default: m.AccountOrdersPage })),
)
const AccountOrderDetailPage = lazy(() =>
  import('@/pages/account/AccountOrderDetailPage').then((m) => ({ default: m.AccountOrderDetailPage })),
)
const AccountLicensesPage = lazy(() =>
  import('@/pages/account/AccountLicensesPage').then((m) => ({ default: m.AccountLicensesPage })),
)
const AccountMembershipsPage = lazy(() =>
  import('@/pages/account/AccountMembershipsPage').then((m) => ({ default: m.AccountMembershipsPage })),
)
const AccountDownloadsPage = lazy(() =>
  import('@/pages/account/AccountDownloadsPage').then((m) => ({ default: m.AccountDownloadsPage })),
)
const AccountProfilePage = lazy(() =>
  import('@/pages/account/AccountProfilePage').then((m) => ({ default: m.AccountProfilePage })),
)
const AccountBillingPage = lazy(() =>
  import('@/pages/account/AccountBillingPage').then((m) => ({ default: m.AccountBillingPage })),
)
const AccountSecurityPage = lazy(() =>
  import('@/pages/account/AccountSecurityPage').then((m) => ({ default: m.AccountSecurityPage })),
)
const AccountSupportPage = lazy(() =>
  import('@/pages/account/AccountSupportPage').then((m) => ({ default: m.AccountSupportPage })),
)
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
)
const AdminBuilderPage = lazy(() =>
  import('@/pages/admin/AdminBuilderPage').then((m) => ({ default: m.AdminBuilderPage })),
)
const BuilderSavedPreviewPage = lazy(() =>
  import('@/pages/admin/BuilderSavedPreviewPage').then((m) => ({ default: m.BuilderSavedPreviewPage })),
)
const AdminProductListPage = lazy(() =>
  import('@/pages/admin/AdminProductListPage').then((m) => ({ default: m.AdminProductListPage })),
)
const AdminProductFormPage = lazy(() =>
  import('@/pages/admin/AdminProductFormPage').then((m) => ({ default: m.AdminProductFormPage })),
)
const AdminCampaignListPage = lazy(() =>
  import('@/pages/admin/AdminCampaignListPage').then((m) => ({ default: m.AdminCampaignListPage })),
)
const AdminCampaignFormPage = lazy(() =>
  import('@/pages/admin/AdminCampaignFormPage').then((m) => ({ default: m.AdminCampaignFormPage })),
)
const AdminConsentsPage = lazy(() =>
  import('@/pages/admin/AdminConsentsPage').then((m) => ({ default: m.AdminConsentsPage })),
)
const AdminEmailCampaignsPage = lazy(() =>
  import('@/pages/admin/AdminEmailCampaignsPage').then((m) => ({ default: m.AdminEmailCampaignsPage })),
)
const DemoRequestPage = lazy(() => import('@/pages/public/DemoRequestPage').then((m) => ({ default: m.DemoRequestPage })))
const UnsubscribePage = lazy(() => import('@/pages/public/UnsubscribePage').then((m) => ({ default: m.UnsubscribePage })))
const AdminDemoRequestsPage = lazy(() =>
  import('@/pages/admin/AdminDemoRequestsPage').then((m) => ({ default: m.AdminDemoRequestsPage })),
)
const AdminPagesPage = lazy(() =>
  import('@/pages/admin/AdminPagesPage').then((m) => ({ default: m.AdminPagesPage })),
)
const AdminContactMessagesPage = lazy(() =>
  import('@/pages/admin/AdminContactMessagesPage').then((m) => ({ default: m.AdminContactMessagesPage })),
)
const AdminCouponListPage = lazy(() =>
  import('@/pages/admin/AdminCouponListPage').then((m) => ({ default: m.AdminCouponListPage })),
)
const AdminCouponFormPage = lazy(() =>
  import('@/pages/admin/AdminCouponFormPage').then((m) => ({ default: m.AdminCouponFormPage })),
)
const AdminBhOverviewPage = lazy(() =>
  import('@/pages/admin/bh/AdminBhOverviewPage').then((m) => ({ default: m.AdminBhOverviewPage })),
)
const AdminBhPricingPage = lazy(() =>
  import('@/pages/admin/bh/AdminBhPricingPage').then((m) => ({ default: m.AdminBhPricingPage })),
)
const AdminBhCampaignsPage = lazy(() =>
  import('@/pages/admin/bh/AdminBhCampaignsPage').then((m) => ({ default: m.AdminBhCampaignsPage })),
)
const AdminBhCampaignEditorPage = lazy(() =>
  import('@/pages/admin/AdminBhCampaignEditorPage').then((m) => ({ default: m.AdminBhCampaignEditorPage })),
)
const AdminBhBarPerformancePage = lazy(() =>
  import('@/pages/admin/bh/AdminBhBarPerformancePage').then((m) => ({
    default: m.AdminBhBarPerformancePage,
  })),
)
const AdminBhDemoRequestsPage = lazy(() =>
  import('@/pages/admin/bh/AdminBhDemoRequestsPage').then((m) => ({ default: m.AdminBhDemoRequestsPage })),
)
const AdminBhOrdersPage = lazy(() =>
  import('@/pages/admin/bh/AdminBhOrdersPage').then((m) => ({ default: m.AdminBhOrdersPage })),
)
const AdminBhBankTransfersPage = lazy(() =>
  import('@/pages/admin/bh/AdminBhBankTransfersPage').then((m) => ({ default: m.AdminBhBankTransfersPage })),
)
const AdminBhLegalArchivesPage = lazy(() =>
  import('@/pages/admin/bh/AdminBhLegalArchivesPage').then((m) => ({ default: m.AdminBhLegalArchivesPage })),
)
const AdminAffiliatePartnerListPage = lazy(() =>
  import('@/pages/admin/AdminAffiliatePartnerListPage').then((m) => ({
    default: m.AdminAffiliatePartnerListPage,
  })),
)
const AdminAffiliatePartnerFormPage = lazy(() =>
  import('@/pages/admin/AdminAffiliatePartnerFormPage').then((m) => ({
    default: m.AdminAffiliatePartnerFormPage,
  })),
)
const AdminAffiliatePartnerDetailPage = lazy(() =>
  import('@/pages/admin/AdminAffiliatePartnerDetailPage').then((m) => ({
    default: m.AdminAffiliatePartnerDetailPage,
  })),
)
const AdminMediaLibraryPage = lazy(() =>
  import('@/pages/admin/AdminMediaLibraryPage').then((m) => ({ default: m.AdminMediaLibraryPage })),
)
const AdminTestDataCleanupPage = lazy(() =>
  import('@/pages/admin/AdminTestDataCleanupPage').then((m) => ({ default: m.AdminTestDataCleanupPage })),
)
const AdminSiteSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSiteSettingsPage').then((m) => ({ default: m.AdminSiteSettingsPage })),
)
const AdminPaymentSettingsPage = lazy(() =>
  import('@/pages/admin/AdminPaymentSettingsPage').then((m) => ({ default: m.AdminPaymentSettingsPage })),
)
const AdminEmailSettingsPage = lazy(() =>
  import('@/pages/admin/AdminEmailSettingsPage').then((m) => ({ default: m.AdminEmailSettingsPage })),
)
const AdminAppearanceSettingsPage = lazy(() =>
  import('@/pages/admin/AdminAppearanceSettingsPage').then((m) => ({ default: m.AdminAppearanceSettingsPage })),
)
const AdminUserSettingsPage = lazy(() =>
  import('@/pages/admin/AdminUserSettingsPage').then((m) => ({ default: m.AdminUserSettingsPage })),
)
const AdminAnalyticsSettingsPage = lazy(() =>
  import('@/pages/admin/AdminAnalyticsSettingsPage').then((m) => ({ default: m.AdminAnalyticsSettingsPage })),
)
const AdminSettingsLayout = lazy(() =>
  import('@/layouts/AdminSettingsLayout').then((m) => ({ default: m.AdminSettingsLayout })),
)
const AdminOrdersPage = lazy(() =>
  import('@/pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage })),
)
const AdminOrderDetailPage = lazy(() =>
  import('@/pages/admin/AdminOrderDetailPage').then((m) => ({ default: m.AdminOrderDetailPage })),
)
const AdminPaymentsPage = lazy(() =>
  import('@/pages/admin/AdminPaymentsPage').then((m) => ({ default: m.AdminPaymentsPage })),
)
const AdminLicensesPage = lazy(() =>
  import('@/pages/admin/AdminLicensesPage').then((m) => ({ default: m.AdminLicensesPage })),
)
const AdminLicenseDetailPage = lazy(() =>
  import('@/pages/admin/AdminLicenseDetailPage').then((m) => ({ default: m.AdminLicenseDetailPage })),
)
const AdminLicenseSettingsPage = lazy(() =>
  import('@/pages/admin/AdminLicenseSettingsPage').then((m) => ({ default: m.AdminLicenseSettingsPage })),
)
const AdminSaasMembershipsPage = lazy(() =>
  import('@/pages/admin/AdminSaasMembershipsPage').then((m) => ({ default: m.AdminSaasMembershipsPage })),
)
const AdminSaasMembershipDetailPage = lazy(() =>
  import('@/pages/admin/AdminSaasMembershipDetailPage').then((m) => ({ default: m.AdminSaasMembershipDetailPage })),
)
const AdminSaasMembershipCreatePage = lazy(() =>
  import('@/pages/admin/AdminSaasMembershipCreatePage').then((m) => ({ default: m.AdminSaasMembershipCreatePage })),
)
const AdminDownloadStatsPage = lazy(() =>
  import('@/pages/admin/AdminDownloadStatsPage').then((m) => ({ default: m.AdminDownloadStatsPage })),
)
const AdminCustomersPage = lazy(() =>
  import('@/pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage })),
)
const AdminCustomerDetailPage = lazy(() =>
  import('@/pages/admin/AdminCustomerDetailPage').then((m) => ({ default: m.AdminCustomerDetailPage })),
)
const AdminCustomerEditPage = lazy(() =>
  import('@/pages/admin/AdminCustomerEditPage').then((m) => ({ default: m.AdminCustomerEditPage })),
)

function LazyPage({ children }: { children: ReactNode }) {
  return (
    <LazyChunkErrorBoundary>
      <Suspense fallback={<PublicRouteSkeleton />}>{children}</Suspense>
    </LazyChunkErrorBoundary>
  )
}

/** Eski PayTR / frontendV3 başarı yönlendirmeleri → frontendV4 ödeme sonuç sayfaları */
function LegacyOrderSuccessRedirect() {
  const { orderNo } = useParams()
  return (
    <Navigate
      to={orderNo ? `/odeme/basarili/${encodeURIComponent(orderNo)}` : '/odeme/basarili'}
      replace
    />
  )
}

function LegacyOrderFailRedirect() {
  const { orderNo } = useParams()
  return (
    <Navigate
      to={orderNo ? `/odeme/basarisiz/${encodeURIComponent(orderNo)}` : '/odeme/basarisiz'}
      replace
    />
  )
}

/**
 * Chunk recovery bayrağını ancak uygulama gerçekten ayağa kalktıktan sonra temizle.
 * Erken clear → Safari/Mac'te asset hatası tekrarlanınca sonsuz reload döngüsü oluşuyordu.
 */
const CHUNK_FLAG_CLEAR_DELAY_MS = 45_000

function RootLayout() {
  useEffect(() => {
    const id = window.setTimeout(() => {
      clearChunkReloadAttemptFlag()
    }, CHUNK_FLAG_CLEAR_DELAY_MS)
    return () => window.clearTimeout(id)
  }, [])

  return (
    <>
      <ScrollToTop />
      <Outlet />
      <AppToast />
    </>
  )
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <AppRouteErrorBoundary />,
    children: [
  {
    element: <SiteLayout />,
    errorElement: <AppRouteErrorBoundary />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'hakkimizda', element: <LazyPage><AboutPage /></LazyPage> },
      { path: 'e-ticaret-altyapisi', element: <Navigate to="/hizmetler/e-ticaret" replace /> },
      { path: 'web-tasarim', element: <Navigate to="/hizmetler/web-tasarim" replace /> },
      { path: 'ozel-yazilim', element: <Navigate to="/hizmetler/yazilim-gelistirme" replace /> },
      { path: 'hizmetler', element: <LazyPage><ServicesPage /></LazyPage> },
      { path: 'hizmetler/:slug', element: <LazyPage><ServiceDetailPage /></LazyPage> },
      {
        path: 'hizmetler/e-ticaret-cozumleri',
        element: <Navigate to="/hizmetler/e-ticaret" replace />,
      },
      {
        path: 'hizmetler/saas-urun-gelistirme',
        element: <Navigate to="/hizmetler/saas" replace />,
      },
      { path: 'cozumler', element: <LazyPage><SolutionsPage /></LazyPage> },
      { path: 'cozumler/datca-topikal', element: <Navigate to="/cozumler" replace /> },
      { path: 'cozumler/bilirkisi-hesaplama', element: <Navigate to="/cozumler" replace /> },
      { path: 'cozumler/:slug', element: <LazyPage><SolutionDetailPage /></LazyPage> },
      { path: 'yazilimlar', element: <LazyPage><SoftwareListPage /></LazyPage> },
      { path: 'yazilimlar/muvekkil-kasa-defteri', element: <LazyPage><MuvekkilKasaComparePage /></LazyPage> },
      { path: 'yazilimlar/kooperatif-yonetim-yazilimi', element: <LazyPage><KoopPlusProductPage /></LazyPage> },
      { path: 'yazilimlar/koopplus', element: <LazyPage><KoopPlusLegacyPathRedirect /></LazyPage> },
      { path: 'yazilimlar/aktuerya-hesaplama', element: <LazyPage><AktueryaProductPage /></LazyPage> },
      { path: 'yazilimlar/avukat-siteleri', element: <LazyPage><AvukatSiteleriPage /></LazyPage> },
      {
        path: 'yazilimlar/bilirkisi-hesap/satin-al',
        element: <LazyPage><BilirkisiCheckoutPage /></LazyPage>,
      },
      {
        path: 'yazilimlar/bilirkisi-hesap/moduller',
        element: <LazyPage><BhModulesIndexPage /></LazyPage>,
      },
      {
        path: 'yazilimlar/bilirkisi-hesap/moduller/:slug',
        element: <LazyPage><BhModuleDetailPage /></LazyPage>,
      },
      { path: 'yazilimlar/:slug', element: <LazyPage><SoftwareDetailPage /></LazyPage> },
      { path: 'k/:code', element: <LazyPage><BilirkisiCampaignRedirectPage /></LazyPage> },
      { path: 'r/:code', element: <LazyPage><AffiliateReferralRedirectPage /></LazyPage> },
      { path: 'blog', element: <LazyPage><BlogListPage /></LazyPage> },
      { path: 'blog/:slug', element: <LazyPage><BlogDetailPage /></LazyPage> },
      { path: 'iletisim', element: <LazyPage><ContactPage /></LazyPage> },
      { path: 'veri-silme-talebi', element: <LazyPage><DataDeletionRequestPage /></LazyPage> },
      { path: 'abonelikten-cik', element: <LazyPage><UnsubscribePage /></LazyPage> },
      { path: 'demo', element: <LazyPage><DemoRequestPage /></LazyPage> },
      { path: 'demo/:product', element: <LazyPage><DemoRequestPage /></LazyPage> },
      { path: 'teklif-al', element: <LazyPage><QuotePage /></LazyPage> },
      { path: 'sepet', element: <LazyPage><CartPage /></LazyPage> },
      { path: 'odeme', element: <LazyPage><CheckoutPage /></LazyPage> },
      { path: 'odeme/basarili', element: <LazyPage><PaymentSuccessPage /></LazyPage> },
      { path: 'odeme/basarili/:orderNo', element: <LazyPage><PaymentSuccessPage /></LazyPage> },
      { path: 'odeme/basarisiz', element: <LazyPage><PaymentFailPage /></LazyPage> },
      { path: 'odeme/basarisiz/:orderNo', element: <LazyPage><PaymentFailPage /></LazyPage> },
      { path: 'siparis-basarili', element: <LegacyOrderSuccessRedirect /> },
      { path: 'siparis-basarili/:orderNo', element: <LegacyOrderSuccessRedirect /> },
      { path: 'siparis-basarisiz', element: <LegacyOrderFailRedirect /> },
      { path: 'siparis-basarisiz/:orderNo', element: <LegacyOrderFailRedirect /> },
      { path: 'yasal/:slug', element: <LazyPage><LegalDocumentPage /></LazyPage> },
      { path: 'yasal-belge/:type', element: <LazyPage><LegalTypeDocumentPage /></LazyPage> },
      { path: 'cerez-politikasi', element: <LazyPage><CookiePolicyPage /></LazyPage> },
      { path: 'yasal/cerez-politikasi', element: <Navigate to="/cerez-politikasi" replace /> },
      { path: 'kvkk-aydinlatma-metni', element: <LazyPage><KvkkPage /></LazyPage> },
      { path: 'yasal/kvkk-aydinlatma-metni', element: <LazyPage><KvkkPage /></LazyPage> },
      { path: 'gizlilik-politikasi', element: <LazyPage><PrivacyPage /></LazyPage> },
      { path: 'yasal/gizlilik-politikasi', element: <LazyPage><PrivacyPage /></LazyPage> },
      { path: 'alt-veri-isleyenler', element: <LazyPage><AltVeriIsleyenlerPage /></LazyPage> },
      { path: 'yasal/alt-veri-isleyenler', element: <LazyPage><AltVeriIsleyenlerPage /></LazyPage> },
      { path: 'kisisel-veri-isleme-eki', element: <LazyPage><KisiselVeriIslemeEkiPage /></LazyPage> },
      { path: 'saklama-ve-imha-politikasi', element: <LazyPage><SaklamaImhaPolitikasiPage /></LazyPage> },
      { path: 'is-ortagi-sozlesmesi', element: <LazyPage><IsOrtagiSozlesmesiPage /></LazyPage> },
      { path: 'acik-riza-metni', element: <LazyPage><AcikRizaMetniPage /></LazyPage> },
      { path: 'yasal/acik-riza-metni', element: <LazyPage><AcikRizaMetniPage /></LazyPage> },
      { path: 'kullanim-sartlari', element: <LazyPage><KullanimSartlariPage /></LazyPage> },
      { path: 'yasal/kullanim-sartlari', element: <LazyPage><KullanimSartlariPage /></LazyPage> },
      { path: 'iade-iptal-kosullari', element: <LazyPage><RefundPolicyPage /></LazyPage> },
      { path: 'yasal/iade-iptal-kosullari', element: <LazyPage><RefundPolicyPage /></LazyPage> },
      { path: 'mesafeli-satis-sozlesmesi', element: <LazyPage><MesafeliSatisSozlesmesiPage /></LazyPage> },
      { path: 'yasal/mesafeli-satis-sozlesmesi', element: <LazyPage><MesafeliSatisSozlesmesiPage /></LazyPage> },
      { path: 'on-bilgilendirme-formu', element: <LazyPage><OnBilgilendirmeFormuPage /></LazyPage> },
      { path: 'yasal/on-bilgilendirme-formu', element: <LazyPage><OnBilgilendirmeFormuPage /></LazyPage> },
      { path: 'giris', element: <LazyPage><CustomerLoginPage /></LazyPage> },
      { path: 'kayit', element: <LazyPage><CustomerRegisterPage /></LazyPage> },
      { path: 'sifremi-unuttum', element: <LazyPage><ForgotPasswordPage /></LazyPage> },
      { path: 'sifre-sifirla', element: <LazyPage><ResetPasswordPage /></LazyPage> },
      {
        element: <CustomerGuard />,
        errorElement: <AppRouteErrorBoundary />,
        children: [
          {
            path: 'hesabim',
            element: (
              <LazyPage>
                <AccountLayout />
              </LazyPage>
            ),
            children: [
              { index: true, element: <LazyPage><AccountDashboardPage /></LazyPage> },
              { path: 'siparisler', element: <LazyPage><AccountOrdersPage /></LazyPage> },
              { path: 'siparisler/:orderNo', element: <LazyPage><AccountOrderDetailPage /></LazyPage> },
              { path: 'lisanslar', element: <LazyPage><AccountLicensesPage /></LazyPage> },
              { path: 'uyelikler', element: <LazyPage><AccountMembershipsPage /></LazyPage> },
              { path: 'indirmeler', element: <LazyPage><AccountDownloadsPage /></LazyPage> },
              { path: 'profil', element: <LazyPage><AccountProfilePage /></LazyPage> },
              { path: 'fatura', element: <LazyPage><AccountBillingPage /></LazyPage> },
              { path: 'adresler', element: <LazyPage><AccountBillingPage /></LazyPage> },
              { path: 'guvenlik', element: <LazyPage><AccountSecurityPage /></LazyPage> },
              { path: 'destek', element: <LazyPage><AccountSupportPage /></LazyPage> },
            ],
          },
        ],
      },
      { path: '*', element: <LazyPage><NotFoundPage /></LazyPage> },
    ],
  },
  {
    element: <PartnerLayout />,
    errorElement: <AppRouteErrorBoundary />,
    children: [
      { path: 'is-ortagi/giris', element: <LazyPage><PartnerAuthPage /></LazyPage> },
      { path: 'is-ortagi', element: <LazyPage><PartnerPortalPage /></LazyPage> },
    ],
  },
  {
    path: 'admin/giris',
    errorElement: <AppRouteErrorBoundary />,
    element: (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <LazyPage>
          <LoginPage />
        </LazyPage>
      </div>
    ),
  },
  {
    element: <AdminGuard />,
    errorElement: <AppRouteErrorBoundary />,
    children: [
      {
        path: 'admin',
        element: (
          <LazyPage>
            <AdminLayout />
          </LazyPage>
        ),
        children: [
          { index: true, element: <LazyPage><AdminDashboardPage /></LazyPage> },
          { path: 'orders', element: <LazyPage><AdminOrdersPage /></LazyPage> },
          { path: 'orders/:id', element: <LazyPage><AdminOrderDetailPage /></LazyPage> },
          { path: 'payments', element: <LazyPage><AdminPaymentsPage /></LazyPage> },
          { path: 'customers', element: <LazyPage><AdminCustomersPage /></LazyPage> },
          { path: 'customers/:id/edit', element: <LazyPage><AdminCustomerEditPage /></LazyPage> },
          { path: 'customers/:id', element: <LazyPage><AdminCustomerDetailPage /></LazyPage> },
          { path: 'saas-subscriptions', element: <LazyPage><AdminSaasMembershipsPage /></LazyPage> },
          { path: 'saas-subscriptions/new', element: <LazyPage><AdminSaasMembershipCreatePage /></LazyPage> },
          { path: 'saas-subscriptions/:id', element: <LazyPage><AdminSaasMembershipDetailPage /></LazyPage> },
          { path: 'licenses', element: <LazyPage><AdminLicensesPage /></LazyPage> },
          { path: 'licenses/:id', element: <LazyPage><AdminLicenseDetailPage /></LazyPage> },
          { path: 'builder', element: <LazyPage><AdminBuilderPage /></LazyPage> },
          { path: 'builder-preview', element: <LazyPage><BuilderSavedPreviewPage /></LazyPage> },
          { path: 'products', element: <LazyPage><AdminProductListPage /></LazyPage> },
          { path: 'products/new', element: <LazyPage><AdminProductFormPage /></LazyPage> },
          { path: 'products/:id/edit', element: <LazyPage><AdminProductFormPage /></LazyPage> },
          { path: 'download-stats', element: <LazyPage><AdminDownloadStatsPage /></LazyPage> },
          { path: 'campaigns', element: <LazyPage><AdminCampaignListPage /></LazyPage> },
          { path: 'campaigns/new', element: <LazyPage><AdminCampaignFormPage /></LazyPage> },
          { path: 'campaigns/:id/edit', element: <LazyPage><AdminCampaignFormPage /></LazyPage> },
          { path: 'coupons', element: <LazyPage><AdminCouponListPage /></LazyPage> },
          { path: 'mesajlar', element: <LazyPage><AdminContactMessagesPage /></LazyPage> },
          { path: 'sayfalar', element: <LazyPage><AdminPagesPage /></LazyPage> },
          { path: 'demo-talepleri', element: <LazyPage><AdminDemoRequestsPage /></LazyPage> },
          { path: 'e-posta', element: <LazyPage><AdminEmailCampaignsPage /></LazyPage> },
          { path: 'ileti-onaylari', element: <LazyPage><AdminConsentsPage /></LazyPage> },
          { path: 'coupons/new', element: <LazyPage><AdminCouponFormPage /></LazyPage> },
          { path: 'coupons/:id/edit', element: <LazyPage><AdminCouponFormPage /></LazyPage> },
          { path: 'bh', element: <LazyPage><AdminBhOverviewPage /></LazyPage> },
          { path: 'bh/fiyatlandirma', element: <LazyPage><AdminBhPricingPage /></LazyPage> },
          { path: 'bh/kampanyalar', element: <LazyPage><AdminBhCampaignsPage /></LazyPage> },
          { path: 'bh/kampanyalar/new', element: <LazyPage><AdminBhCampaignEditorPage /></LazyPage> },
          { path: 'bh/kampanyalar/:id', element: <LazyPage><AdminBhCampaignEditorPage /></LazyPage> },
          { path: 'bh/baro-performansi', element: <LazyPage><AdminBhBarPerformancePage /></LazyPage> },
          { path: 'bh/demo-talepleri', element: <LazyPage><AdminBhDemoRequestsPage /></LazyPage> },
          { path: 'bh/siparisler', element: <LazyPage><AdminBhOrdersPage /></LazyPage> },
          { path: 'bh/havale', element: <LazyPage><AdminBhBankTransfersPage /></LazyPage> },
          { path: 'bh/sozlesme-arsivi', element: <LazyPage><AdminBhLegalArchivesPage /></LazyPage> },
          { path: 'is-ortaklari', element: <LazyPage><AdminAffiliatePartnerListPage /></LazyPage> },
          { path: 'is-ortaklari/yeni', element: <LazyPage><AdminAffiliatePartnerFormPage /></LazyPage> },
          { path: 'is-ortaklari/:id', element: <LazyPage><AdminAffiliatePartnerDetailPage /></LazyPage> },
          { path: 'is-ortaklari/:id/duzenle', element: <LazyPage><AdminAffiliatePartnerFormPage /></LazyPage> },
          { path: 'media', element: <LazyPage><AdminMediaLibraryPage /></LazyPage> },
          { path: 'test-data-cleanup', element: <LazyPage><AdminTestDataCleanupPage /></LazyPage> },
          {
            path: 'settings',
            element: (
              <LazyPage>
                <AdminSettingsLayout />
              </LazyPage>
            ),
            children: [
              { index: true, element: <Navigate to="site" replace /> },
              { path: 'site', element: <LazyPage><AdminSiteSettingsPage /></LazyPage> },
              { path: 'analytics', element: <LazyPage><AdminAnalyticsSettingsPage /></LazyPage> },
              { path: 'payment', element: <LazyPage><AdminPaymentSettingsPage /></LazyPage> },
              { path: 'email', element: <LazyPage><AdminEmailSettingsPage /></LazyPage> },
              { path: 'appearance', element: <LazyPage><AdminAppearanceSettingsPage /></LazyPage> },
              { path: 'users', element: <LazyPage><AdminUserSettingsPage /></LazyPage> },
              { path: 'licenses', element: <LazyPage><AdminLicenseSettingsPage /></LazyPage> },
            ],
          },
        ],
      },
    ],
  },
    ],
  },
])
