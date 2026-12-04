/**
 * Browserless build-time prerender (no Playwright/Chromium).
 * Uses react-dom/server + Railway public API (with static fallbacks).
 * Client still bootstraps via createRoot (replaces #root) — crawler-first HTML.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement as h, Fragment } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  BH_MODULE_SEO_SLUGS,
  bhModuleDetailPath,
  isCanonicalBhModuleSeoSlug,
} from './lib/bhModuleSeoSlugs.mjs'
import {
  buildHomeLcpPreloadLinks,
  extractHomeLcp,
  serializeLcpPreloadLink,
} from '../src/media/lcpHeroPreload.mjs'
import {
  BOOT_LOGO_HEIGHT,
  BOOT_LOGO_WIDTH_DEFAULT,
  buildPublicLogoUrl,
  clampBootLogoWidth,
  extractPublicLogoBoot,
  serializePublicBootScript,
} from '../src/lib/publicBootState.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST = path.join(ROOT, 'dist')
const SITEMAP = path.join(DIST, 'sitemap.xml')

const SITE = 'https://www.woontegra.com'
const ORGANIZATION_ID = `${SITE}/#organization`
const SOCIAL_PROFILES = [
  { label: 'LinkedIn', url: 'https://www.linkedin.com/company/woontegra' },
  { label: 'Instagram', url: 'https://www.instagram.com/woontegra_teknoloji/' },
  { label: 'Facebook', url: 'https://www.facebook.com/woontegra' },
  { label: 'YouTube', url: 'https://www.youtube.com/@woontegra_teknoloji' },
  { label: 'X', url: 'https://x.com/woontegra' },
  { label: 'Pinterest', url: 'https://tr.pinterest.com/0ei678dnhl2k9nvivv87o3oaoay1bs/' },
]
const SOFTWARE_ENTITY_HUB = [
  {
    name: 'Bilirkişi Hesap',
    path: '/yazilimlar/bilirkisi-hesap',
    description: 'İş hukuku ve bilirkişilik hesaplamaları için Woontegra web yazılımı.',
  },
  {
    name: 'Aktüerya Hesaplama',
    path: '/yazilimlar/aktuerya-hesaplama',
    description: 'Trafik ve iş kazası tazminat hesapları için Woontegra web yazılımı.',
  },
  {
    name: 'Avukat Siteleri',
    path: '/yazilimlar/avukat-siteleri',
    description: 'Avukatlar ve hukuk büroları için KVKK uyumlu web sitesi ve yönetim paneli.',
  },
  {
    name: 'Müvekkil Kasa Defteri',
    path: '/yazilimlar/muvekkil-kasa-defteri',
    description: 'Avukat büroları için Woontegra masaüstü ve web tabanlı kasa defteri.',
  },
  {
    name: 'KoopPlus',
    path: '/yazilimlar/kooperatif-yonetim-yazilimi',
    description: 'Kooperatif üye, aidat, tahsilat, kasa ve banka süreçleri için masaüstü yazılım.',
  },
  {
    name: 'Şifre Kasası',
    path: '/yazilimlar/sifre-kasasi',
    description: 'Woontegra’nın ücretsiz Windows şifre yönetim aracı.',
  },
]
const API_BASE = (() => {
  const raw =
    process.env.PRERENDER_API_URL?.trim() ||
    process.env.SITEMAP_API_URL?.trim() ||
    'https://websitebackend-production-ab6e.up.railway.app/api'
  const normalized = raw.replace(/\/+$/, '')
  return normalized.endsWith('/api') ? normalized : `${normalized}/api`
})()
const API_TIMEOUT_MS = 10_000

const PRIORITY_ROUTES = [
  '/',
  '/hakkimizda',
  '/iletisim',
  '/yazilimlar',
  '/yazilimlar/muvekkil-kasa-defteri',
  '/yazilimlar/kooperatif-yonetim-yazilimi',
  '/yazilimlar/sifre-kasasi',
  '/yazilimlar/bilirkisi-hesap',
  '/yazilimlar/aktuerya-hesaplama',
  '/yazilimlar/avukat-siteleri',
  '/hizmetler',
  '/cozumler',
  '/blog',
  '/gizlilik-politikasi',
  '/kvkk-aydinlatma-metni',
  '/cerez-politikasi',
  '/acik-riza-metni',
  '/kullanim-sartlari',
  '/mesafeli-satis-sozlesmesi',
  '/on-bilgilendirme-formu',
  '/iade-iptal-kosullari',
  '/veri-silme-talebi',
]

const BLOCKED_PREFIXES = [
  '/admin',
  '/giris',
  '/kayit',
  '/sifremi-',
  '/sifre-sifirla',
  '/sepet',
  '/odeme',
  '/hesabim',
  '/builder-preview',
  '/api',
  '/is-ortagi',
  '/yasal/',
  '/yasal-belge/',
  '/teklif-al',
  '/r/',
]

const BLOCKED_EXACT = new Set(['/yazilimlar/koopplus'])

const PAGE_SEO = {
  '/': {
    title: 'Woontegra | Yazılım, E-Ticaret ve Dijital Dönüşüm Çözümleri',
    description:
      'Woontegra Teknoloji Yazılım ve Dijital Hizmetler Ltd. Şti.; işletmeler için özel yazılım, e-ticaret altyapısı, web sitesi, masaüstü yazılım ve dijital dönüşüm çözümleri geliştirir.',
    h1: 'Woontegra, fikrinizi yalnızca yayına almakla kalmaz; onu çalışan, ölçülebilir ve sürdürülebilir bir dijital sisteme dönüştürür.',
  },
  '/hakkimizda': {
    title: 'Woontegra Hakkında | Woontegra Teknoloji Yazılım',
    description:
      'Woontegra Teknoloji Yazılım ve Dijital Hizmetler Ltd. Şti.; özel yazılım, e-ticaret altyapısı, web tasarım ve dijital sistem çözümleri geliştiren yazılım şirketidir.',
    h1: "Woontegra'yı Tanıyın",
  },
  '/iletisim': {
    title: 'Woontegra İletişim | Woontegra Teknoloji',
    description:
      'Woontegra Teknoloji Yazılım ve Dijital Hizmetler Ltd. Şti. ile iletişime geçin. Yazılım, lisans ve proje sorularınız için bize ulaşın.',
    h1: 'İletişim',
  },
  '/yazilimlar': {
    title: 'Woontegra Yazılımları | İşletmelere Özel Yazılım Çözümleri',
    description:
      'Woontegra yazılımları; işletmeler için masaüstü programlar, SaaS ürünleri ve lisanslı dijital çözümler sunar.',
    h1: 'Dijital Ürünler ve Yazılımlar',
  },
  '/yazilimlar/aktuerya-hesaplama': {
    title: 'Aktüerya Hesaplama | Trafik ve İş Kazası Tazminat Hesabı | Woontegra',
    description:
      'Aktüerya Hesaplama; trafik ve iş kazalarında yaralanma ile ölüm tazminatı hesaplarını web, masaüstü ve mobil üzerinden yönetmenizi sağlar.',
    h1: 'Aktüeryal Tazminat Hesaplamaları Tek Platformda',
  },
  '/yazilimlar/avukat-siteleri': {
    title: 'Avukat Siteleri | KVKK Uyumlu Hukuk Bürosu Web Sitesi | Woontegra',
    description:
      'Avukatlara ve hukuk bürolarına özel: 10 hazır tema, KVKK uyumlu formlar, makale sistemi, kurumsal e-posta ve kolay yönetim paneli. Online satış yoktur; bizi arayın.',
    h1: 'Hukuk büronuz için KVKK uyumlu, reklam yasağına uygun web sitesi',
  },
  '/yazilimlar/kooperatif-yonetim-yazilimi': {
    title: 'Kooperatif Yönetim Yazılımı | KoopPlus | Woontegra',
    description:
      'Kooperatif yönetim yazılımı KoopPlus ile üye, aidat, tahsilat, faiz, kasa ve banka yönetimini tek masaüstü uygulamada toplayın. 7 gün ücretsiz deneyin.',
    h1: 'Kooperatif yönetimini tek merkezde toplayın.',
  },
  '/hizmetler': {
    title: 'Woontegra Hizmetleri | Yazılım ve Dijital Çözümler',
    description:
      'Woontegra hizmetleri: özel yazılım geliştirme, SaaS ürün altyapısı, e-ticaret, web tasarım ve marka danışmanlığı çözümleri.',
    h1: 'Hizmetler',
  },
  '/cozumler': {
    title: 'Woontegra Çözümleri | Sektörel Yazılım ve Dijital Sistemler',
    description:
      'Woontegra çözümleri; işletmelerin operasyon, satış ve dijital süreçleri için hazırlanan yazılım ve sistem yaklaşımlarını sunar.',
    h1: 'Çözümler',
  },
  '/blog': {
    title: 'Woontegra Blog | Yazılım ve Dijital Dönüşüm',
    description: 'Woontegra blog — yazılım, e-ticaret, SaaS ve dijital dönüşüm üzerine rehber içerikler.',
    h1: 'Blog',
  },
  '/veri-silme-talebi': {
    title: 'Kullanıcı Verilerinin Silinmesi | Woontegra MailCenter',
    description:
      'MailCenter ve Meta WhatsApp bağlantıları kapsamında saklanan kullanıcı verilerinin silinmesi için izlenecek adımlar.',
    h1: 'Veri Silme Talebi',
  },
  '/gizlilik-politikasi': {
    title: 'Gizlilik Politikası | Woontegra',
    description: 'Woontegra gizlilik politikası.',
    h1: 'Gizlilik Politikası',
  },
  '/kvkk-aydinlatma-metni': {
    title: 'KVKK Aydınlatma Metni | Woontegra',
    description: 'Woontegra KVKK aydınlatma metni.',
    h1: 'KVKK Aydınlatma Metni',
  },
  '/cerez-politikasi': {
    title: 'Çerez Politikası | Woontegra',
    description: 'Woontegra çerez politikası.',
    h1: 'Çerez Politikası',
  },
  '/acik-riza-metni': {
    title: 'Açık Rıza Metni | Woontegra',
    description: 'Woontegra açık rıza metni.',
    h1: 'Açık Rıza Metni',
  },
  '/kullanim-sartlari': {
    title: 'Kullanım Şartları | Woontegra',
    description: 'Woontegra kullanım şartları.',
    h1: 'Kullanım Şartları',
  },
  '/mesafeli-satis-sozlesmesi': {
    title: 'Mesafeli Satış Sözleşmesi | Woontegra',
    description: 'Woontegra mesafeli satış sözleşmesi.',
    h1: 'Mesafeli Satış Sözleşmesi',
  },
  '/on-bilgilendirme-formu': {
    title: 'Ön Bilgilendirme Formu | Woontegra',
    description: 'Woontegra ön bilgilendirme formu.',
    h1: 'Ön Bilgilendirme Formu',
  },
  '/iade-iptal-kosullari': {
    title: 'İade ve İptal Koşulları | Woontegra',
    description: 'Woontegra iade ve iptal koşulları.',
    h1: 'İade ve İptal Koşulları',
  },
}

const PRODUCT_FALLBACKS = {
  'bilirkisi-hesap': {
    name: 'Bilirkişi Hesaplama Yazılımı',
    title: 'Bilirkişi Hesaplama Yazılımı | Woontegra Yazılımları',
    description:
      'İşçilik alacakları, kıdem-ihbar tazminatı, fazla mesai ve yıllık izin hesaplamalarını web tabanlı olarak hazırlamak için geliştirilen Bilirkişi Hesaplama Yazılımı.',
    body: 'Bilirkişi Hesaplama Yazılımı; iş hukuku ve bilirkişilik süreçlerinde kullanılan hesaplama kalemlerini tek merkezde toplayan, web tabanlı bir Woontegra yazılımıdır.',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web Browser',
  },
  'muvekkil-kasa-defteri': {
    name: 'Müvekkil Kasa Defteri',
    title: 'Müvekkil Kasa Defteri Masaüstü ve Web Tabanlı Karşılaştırması | Woontegra',
    description:
      'Müvekkil Kasa Defteri masaüstü ve web tabanlı sürümlerini karşılaştırın; büronuza uygun kullanım ve erişim modelini seçin.',
    body: 'Müvekkil Kasa Defteri: Size Uygun Sürümü Seçin. Woontegra’nın avukat büroları için geliştirdiği masaüstü ve web tabanlı kasa defteri yazılımlarını karşılaştırın.',
    applicationCategory: 'BusinessApplication',
    h1: 'Müvekkil Kasa Defteri: Size Uygun Sürümü Seçin',
  },
  koopplus: {
    name: 'KoopPlus',
    title: 'Kooperatif Yönetim Yazılımı | KoopPlus | Woontegra',
    description:
      'Kooperatif yönetim yazılımı KoopPlus ile üye, aidat, tahsilat, faiz, kasa ve banka yönetimini tek masaüstü uygulamada toplayın. 7 gün ücretsiz deneyin.',
    body: 'KoopPlus, kooperatif yönetim yazılımıdır. Üye, aidat, tahsilat, faiz, kasa ve banka süreçlerini tek masaüstü uygulamada yönetmek için geliştirilen Woontegra yazılımıdır. 7 gün ücretsiz denenebilir. Windows sürümü kullanıma hazırdır; macOS sürümü yakında sunulacaktır.',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Windows',
    h1: 'Kooperatif yönetimini tek merkezde toplayın.',
  },
  'aktuerya-hesaplama': {
    name: 'Aktüerya Hesaplama',
    title: 'Aktüerya Hesaplama | Trafik ve İş Kazası Tazminat Hesabı | Woontegra',
    description:
      'Aktüerya Hesaplama; trafik ve iş kazalarında yaralanma ile ölüm tazminatı hesaplarını web, masaüstü ve mobil üzerinden yönetmenizi sağlar.',
    body: 'Aktüerya Hesaplama, trafik ve iş kazalarında yaralanma ile ölüm tazminatı hesapları için geliştirilen Woontegra platformudur. Web, Windows, macOS ve mobil sürümleri vardır. Hesap çıktısı üretir; dava sonucu garantisi vermez.',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, Windows, macOS',
    h1: 'Aktüeryal Tazminat Hesaplamaları Tek Platformda',
  },
  'avukat-siteleri': {
    name: 'Avukat Siteleri',
    title: 'Avukat Siteleri | KVKK Uyumlu Hukuk Bürosu Web Sitesi | Woontegra',
    description:
      'Avukatlara ve hukuk bürolarına özel: 10 hazır tema, KVKK uyumlu formlar, makale sistemi, kurumsal e-posta ve kolay yönetim paneli. Online satış yoktur; bizi arayın.',
    body: 'Avukat Siteleri; hukuk büroları için KVKK uyumlu, reklam yasağına uygun web sitesi ve yönetim panelidir. Online satış yoktur; kurulum ve yıllık hizmet için Woontegra ile iletişime geçilir.',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    h1: 'Hukuk büronuz için KVKK uyumlu, reklam yasağına uygun web sitesi',
  },
  'sifre-kasasi': {
    name: 'Woontegra Şifre Kasası',
    title: 'Woontegra Şifre Kasası | Ücretsiz Windows Şifre Yönetim Aracı',
    description:
      "Giriş URL'lerinizi, kullanıcı adlarınızı, şifrelerinizi ve notlarınızı yerel ve şifreli şekilde saklayın.",
    body: 'Ücretsiz Woontegra Şifre Kasası; Woontegra tarafından geliştirilen yerel ve şifreli Windows şifre yönetim aracıdır.',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Windows',
    h1: 'Ücretsiz Woontegra Şifre Kasası',
    price: 0,
    priceCurrency: 'TRY',
  },
}

const SERVICE_TITLES = {
  saas: 'SaaS',
  'web-tasarim': 'Web Tasarım',
  'yazilim-gelistirme': 'Yazılım Geliştirme',
  'e-ticaret': 'E-Ticaret',
}

const SOLUTION_TITLES = {
  'e-ticaret-altyapisi': 'E-Ticaret Altyapısı',
  'pazaryeri-entegrasyonu': 'Pazaryeri Entegrasyonu',
  'siparis-yonetimi': 'Sipariş Yönetimi',
  'stok-fiyat-yonetimi': 'Stok ve Fiyat Yönetimi',
  'dijital-operasyon': 'Dijital Operasyon',
  'ozel-yazilim-surecleri': 'Özel Yazılım Süreçleri',
}

function normalizePath(p) {
  const clean = String(p || '/').split('?')[0].split('#')[0]
  if (!clean || clean === '/') return '/'
  return clean.endsWith('/') && clean.length > 1 ? clean.slice(0, -1) : clean
}

function isBlocked(route) {
  const p = normalizePath(route)
  if (BLOCKED_EXACT.has(p)) return true
  return BLOCKED_PREFIXES.some((prefix) => p === prefix || p.startsWith(prefix))
}

function siteUrl(route) {
  const p = normalizePath(route)
  return p === '/' ? `${SITE}/` : `${SITE}${p}`
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

async function fetchJson(pathname) {
  const url = `${API_BASE}${pathname.startsWith('/') ? pathname : `/${pathname}`}`
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), API_TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function unwrapData(payload) {
  if (!payload || typeof payload !== 'object') return null
  if ('data' in payload) return payload.data
  return payload
}

function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: 'Woontegra',
    legalName: 'Woontegra Teknoloji Yazılım ve Dijital Hizmetler Ltd. Şti.',
    url: SITE,
    logo: `${SITE}/images/woontegra-logo.svg`,
    description:
      'Woontegra, işletmeler için özel yazılım, e-ticaret altyapısı, web sitesi ve dijital dönüşüm çözümleri geliştiren bir yazılım şirketidir.',
    email: 'info@woontegra.com',
    telephone: '+90 532 317 17 55',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'İskele Mahallesi Bademli Caddesi Hanlılar 2 Sitesi 43/6 Datça / Muğla 48900',
      addressLocality: 'Datça',
      addressRegion: 'Muğla',
      addressCountry: 'TR',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      email: 'info@woontegra.com',
      telephone: '+90 532 317 17 55',
      availableLanguage: ['Turkish'],
    },
    sameAs: SOCIAL_PROFILES.map((p) => p.url),
  }
}

function webSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Woontegra',
    url: `${SITE}/`,
    publisher: { '@id': ORGANIZATION_ID },
  }
}

function softwareApplicationSchema(input) {
  const org = { '@id': ORGANIZATION_ID }
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: input.name,
    description: input.description,
    url: input.url,
    applicationCategory: input.applicationCategory || 'BusinessApplication',
    publisher: org,
    author: org,
    creator: org,
  }
  if (input.operatingSystem) schema.operatingSystem = input.operatingSystem
  if (input.price != null && Number.isFinite(input.price)) {
    schema.offers = {
      '@type': 'Offer',
      price: String(input.price),
      priceCurrency: input.priceCurrency || 'TRY',
      url: input.url,
      availability: 'https://schema.org/InStock',
    }
  }
  return schema
}

function breadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: siteUrl(item.path),
    })),
  }
}

function routesFromSitemap() {
  if (!fs.existsSync(SITEMAP)) return []
  const xml = fs.readFileSync(SITEMAP, 'utf8')
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => {
      try {
        return normalizePath(new URL(m[1].trim()).pathname)
      } catch {
        return null
      }
    })
    .filter(Boolean)
}

function collectRoutes() {
  const set = new Set()
  for (const route of [...PRIORITY_ROUTES, ...routesFromSitemap()]) {
    const p = normalizePath(route)
    if (!isBlocked(p)) set.add(p)
  }
  // Canonical BH module SEO pages (same registry as sitemap generator)
  for (const slug of BH_MODULE_SEO_SLUGS) {
    const p = normalizePath(bhModuleDetailPath(slug))
    if (!isBlocked(p)) set.add(p)
  }
  return [...set].sort((a, b) => a.localeCompare(b))
}

function scrubAdminPreloads(html) {
  // Public HTML must not render-block on admin chunk assets (JS preload or CSS).
  return html
    .replace(/<link[^>]+rel="modulepreload"[^>]+href="[^"]*admin-[^"]+\.js"[^>]*>\s*/gi, '')
    .replace(/<link[^>]+rel="stylesheet"[^>]+href="[^"]*admin-[^"]+\.css"[^>]*>\s*/gi, '')
    .replace(/<link[^>]+href="[^"]*admin-[^"]+\.css"[^>]+rel="stylesheet"[^>]*>\s*/gi, '')
}

function outputPathForRoute(route) {
  if (route === '/') return path.join(DIST, 'index.html')
  return path.join(DIST, route.replace(/^\//, ''), 'index.html')
}

function stripTags(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function loadProduct(slug) {
  const raw = unwrapData(await fetchJson(`/products/${encodeURIComponent(slug)}`))
  if (!raw || typeof raw !== 'object') return null
  return raw
}

async function resolvePageModel(route, cache) {
  const seoBase = PAGE_SEO[route]
  const jsonLd = [organizationSchema()]
  let title = seoBase?.title || 'Woontegra'
  let description = seoBase?.description || PAGE_SEO['/'].description
  let h1 = seoBase?.h1 || 'Woontegra'
  let bodyText = description
  let crumbs = [{ name: 'Ana Sayfa', path: '/' }]

  if (route === '/') {
    jsonLd.push(webSiteSchema())
    const home = unwrapData(await fetchJson('/page-content/home'))
    if (home && typeof home === 'object') {
      const seoTitle = String(home.seoTitle || '').trim()
      const seoDescription = String(home.seoDescription || '').trim()
      if (seoTitle) title = seoTitle
      if (seoDescription) description = seoDescription
      const introTitle = home.intro?.title || home.hero?.title
      if (introTitle) {
        h1 = String(introTitle)
        bodyText = `${h1} ${description}`
      }
    }
    bodyText = `${bodyText} Woontegra yazılım, e-ticaret ve dijital dönüşüm çözümleri sunar.`
    const lcp = extractHomeLcp(home)
    return { title, description, h1, bodyText, jsonLd, crumbs, lcp, lcpLinks: buildHomeLcpPreloadLinks(lcp) }
  }

  if (route === '/hakkimizda') {
    crumbs.push({ name: 'Hakkımızda', path: route })
    jsonLd.push(breadcrumbSchema(crumbs))
    const about = unwrapData(await fetchJson('/page-content/about'))
    if (about?.heroTitle) h1 = String(about.heroTitle)
    if (about?.seoTitle) title = String(about.seoTitle)
    if (about?.seoDescription) description = String(about.seoDescription)
    bodyText = `${h1}. ${description} Woontegra yazılım, web ve masaüstü ürünleri geliştiren bir yazılım şirketidir.`
    return { title, description, h1, bodyText, jsonLd, crumbs }
  }

  if (route === '/iletisim') {
    crumbs.push({ name: 'İletişim', path: route })
    jsonLd.push(breadcrumbSchema(crumbs))
    bodyText = `${h1}. ${description} E-posta: info@woontegra.com. Telefon: +90 532 317 17 55.`
    return { title, description, h1, bodyText, jsonLd, crumbs }
  }

  if (route === '/yazilimlar') {
    crumbs.push({ name: 'Yazılımlar', path: route })
    jsonLd.push(breadcrumbSchema(crumbs))
    bodyText = `${h1}. Woontegra yazılımları: Bilirkişi Hesap, Aktüerya Hesaplama, Avukat Siteleri, Müvekkil Kasa Defteri, KoopPlus ve Şifre Kasası.`
    return { title, description, h1, bodyText, jsonLd, crumbs, hubProducts: true }
  }

  if (route === '/yazilimlar/bilirkisi-hesap') {
    const fb = PRODUCT_FALLBACKS['bilirkisi-hesap']
    const product = (await loadProduct('bilirkisi-hesap')) || fb
    title = product.seoTitle || fb.title
    description = product.seoDescription || product.shortDescription || fb.description
    h1 = product.name || fb.name
    bodyText = `${h1}. ${stripTags(product.description || fb.body)} Woontegra ürünüdür.`
    crumbs.push({ name: 'Yazılımlar', path: '/yazilimlar' }, { name: h1, path: route })
    jsonLd.push(
      softwareApplicationSchema({
        name: h1,
        description,
        url: siteUrl(route),
        applicationCategory: fb.applicationCategory,
        operatingSystem: fb.operatingSystem,
      }),
      breadcrumbSchema(crumbs),
    )
    return { title, description, h1, bodyText, jsonLd, crumbs }
  }

  if (route === '/yazilimlar/muvekkil-kasa-defteri') {
    const fb = PRODUCT_FALLBACKS['muvekkil-kasa-defteri']
    const desktop = await loadProduct('muvekkil-kasa-defteri-yazilimi')
    const saas = await loadProduct('muvekkil-kasa-defteri-web-tabanli')
    title = fb.title
    description = fb.description
    h1 = fb.h1
    const bits = [fb.body]
    if (desktop?.name) bits.push(`Masaüstü: ${desktop.name}.`)
    if (saas?.name) bits.push(`Web tabanlı: ${saas.name}.`)
    bodyText = bits.join(' ')
    crumbs.push({ name: 'Yazılımlar', path: '/yazilimlar' }, { name: 'Müvekkil Kasa Defteri', path: route })
    jsonLd.push(
      softwareApplicationSchema({
        name: fb.name,
        description,
        url: siteUrl(route),
        applicationCategory: fb.applicationCategory,
      }),
      breadcrumbSchema(crumbs),
    )
    return { title, description, h1, bodyText, jsonLd, crumbs }
  }

  if (route === '/yazilimlar/kooperatif-yonetim-yazilimi') {
    const fb = PRODUCT_FALLBACKS.koopplus
    const product = await loadProduct('koopplus')
    title = fb.title
    description = fb.description
    h1 = fb.h1
    bodyText = fb.body
    crumbs.push({ name: 'Yazılımlar', path: '/yazilimlar' }, { name: 'Kooperatif Yönetim Yazılımı', path: route })
    jsonLd.push(
      softwareApplicationSchema({
        name: fb.name,
        description,
        url: siteUrl(route),
        applicationCategory: fb.applicationCategory,
        operatingSystem: fb.operatingSystem,
        price: typeof product?.price === 'number' ? product.price : null,
        priceCurrency: product?.currency || 'TRY',
      }),
      breadcrumbSchema(crumbs),
    )
    return { title, description, h1, bodyText, jsonLd, crumbs }
  }

  if (route === '/yazilimlar/aktuerya-hesaplama') {
    const fb = PRODUCT_FALLBACKS['aktuerya-hesaplama']
    title = fb.title
    description = fb.description
    h1 = fb.h1
    bodyText = `${h1}. ${fb.body}`
    crumbs.push({ name: 'Yazılımlar', path: '/yazilimlar' }, { name: fb.name, path: route })
    jsonLd.push(
      softwareApplicationSchema({
        name: fb.name,
        description,
        url: siteUrl(route),
        applicationCategory: fb.applicationCategory,
        operatingSystem: fb.operatingSystem,
      }),
      breadcrumbSchema(crumbs),
    )
    return { title, description, h1, bodyText, jsonLd, crumbs }
  }

  if (route === '/yazilimlar/avukat-siteleri') {
    const fb = PRODUCT_FALLBACKS['avukat-siteleri']
    title = fb.title
    description = fb.description
    h1 = fb.h1
    bodyText = `${h1}. ${fb.body}`
    crumbs.push({ name: 'Yazılımlar', path: '/yazilimlar' }, { name: fb.name, path: route })
    jsonLd.push(
      softwareApplicationSchema({
        name: fb.name,
        description,
        url: siteUrl(route),
        applicationCategory: fb.applicationCategory,
        operatingSystem: fb.operatingSystem,
      }),
      breadcrumbSchema(crumbs),
    )
    return { title, description, h1, bodyText, jsonLd, crumbs }
  }

  if (route === '/yazilimlar/sifre-kasasi') {
    const fb = PRODUCT_FALLBACKS['sifre-kasasi']
    const product = (await loadProduct('sifre-kasasi')) || fb
    title = product.seoTitle || fb.title
    description = product.seoDescription || product.shortDescription || fb.description
    h1 = product.name?.includes('Şifre') ? product.name : fb.h1
    bodyText = `${h1}. ${stripTags(product.description || fb.body)}`
    crumbs.push({ name: 'Yazılımlar', path: '/yazilimlar' }, { name: h1, path: route })
    jsonLd.push(
      softwareApplicationSchema({
        name: product.name || fb.name,
        description,
        url: siteUrl(route),
        applicationCategory: fb.applicationCategory,
        operatingSystem: fb.operatingSystem,
        price: typeof product.price === 'number' ? product.price : fb.price,
        priceCurrency: product.currency || fb.priceCurrency,
      }),
      breadcrumbSchema(crumbs),
    )
    return { title, description, h1, bodyText, jsonLd, crumbs }
  }

  // BH module detail pages — CMS bhModulePages ∩ canonical SEO slug registry
  const bhModulePrefix = '/yazilimlar/bilirkisi-hesap/moduller/'
  if (route.startsWith(bhModulePrefix)) {
    const slug = route.slice(bhModulePrefix.length)
    if (isCanonicalBhModuleSeoSlug(slug)) {
      if (!cache.bhModulePages) {
        const raw = unwrapData(await fetchJson('/page-content/bhModulePages'))
        cache.bhModulePages = raw?.pages && typeof raw.pages === 'object' ? raw.pages : {}
      }
      const page = cache.bhModulePages[slug]
      const fallbackTitle = slug.replace(/-/g, ' ')
      h1 = String(page?.title || fallbackTitle).trim() || fallbackTitle
      title = String(page?.seoTitle || `${h1} | Bilirkişi Hesap`).trim()
      description = String(
        page?.seoDescription || page?.shortDescription || `${h1} hesaplama — Bilirkişi Hesap | Woontegra.`,
      ).trim()
      bodyText = `${h1}. ${description} Woontegra Bilirkişi Hesap modülü.`
      crumbs.push(
        { name: 'Yazılımlar', path: '/yazilimlar' },
        { name: 'Bilirkişi Hesap', path: '/yazilimlar/bilirkisi-hesap' },
        { name: h1, path: route },
      )
      jsonLd.push(breadcrumbSchema(crumbs))
      return { title, description, h1, bodyText, jsonLd, crumbs }
    }
  }

  if (route.startsWith('/yazilimlar/') && route !== '/yazilimlar') {
    const slug = route.slice('/yazilimlar/'.length)
    const product = await loadProduct(slug)
    if (product?.name) {
      title = product.seoTitle || `${product.name} | Woontegra Yazılımları`
      description = product.seoDescription || product.shortDescription || description
      h1 = product.name
      bodyText = `${h1}. ${stripTags(product.description || description)}`
      crumbs.push({ name: 'Yazılımlar', path: '/yazilimlar' }, { name: h1, path: route })
      jsonLd.push(
        softwareApplicationSchema({
          name: h1,
          description,
          url: siteUrl(route),
          price: typeof product.price === 'number' ? product.price : null,
          priceCurrency: product.currency || 'TRY',
        }),
        breadcrumbSchema(crumbs),
      )
      return { title, description, h1, bodyText, jsonLd, crumbs }
    }
  }

  if (route.startsWith('/hizmetler/') && route !== '/hizmetler') {
    const slug = route.slice('/hizmetler/'.length)
    const label = SERVICE_TITLES[slug] || slug
    h1 = label
    title = PAGE_SEO[route]?.title || `${label} | Woontegra Hizmetleri`
    description = PAGE_SEO[route]?.description || `${label} hizmeti — Woontegra.`
    bodyText = `${h1}. ${description}`
    crumbs.push({ name: 'Hizmetler', path: '/hizmetler' }, { name: h1, path: route })
    jsonLd.push(breadcrumbSchema(crumbs))
    return { title, description, h1, bodyText, jsonLd, crumbs }
  }

  if (route.startsWith('/cozumler/') && route !== '/cozumler') {
    const slug = route.slice('/cozumler/'.length)
    const label = SOLUTION_TITLES[slug] || slug
    h1 = label
    title = `${label} | Woontegra Çözümleri`
    description = `${label} çözümü — Woontegra yazılım ve dijital sistem yaklaşımları.`
    bodyText = `${h1}. ${description}`
    crumbs.push({ name: 'Çözümler', path: '/cozumler' }, { name: h1, path: route })
    jsonLd.push(breadcrumbSchema(crumbs))
    return { title, description, h1, bodyText, jsonLd, crumbs }
  }

  if (route.startsWith('/blog/') && route !== '/blog') {
    const slug = route.slice('/blog/'.length)
    if (!cache.blogBySlug) {
      const list = unwrapData(await fetchJson('/blog/posts'))
      cache.blogBySlug = new Map()
      if (Array.isArray(list)) {
        for (const post of list) {
          if (post?.slug) cache.blogBySlug.set(String(post.slug), post)
        }
      }
    }
    let post = cache.blogBySlug.get(slug)
    if (!post) post = unwrapData(await fetchJson(`/blog/posts/${encodeURIComponent(slug)}`))
    if (post?.title) {
      title = post.title
      description = post.excerpt || post.seoDescription || description
      h1 = post.title
      bodyText = `${h1}. ${stripTags(post.content || post.excerpt || description)}`
      crumbs.push({ name: 'Blog', path: '/blog' }, { name: h1, path: route })
      jsonLd.push(breadcrumbSchema(crumbs))
      return { title, description, h1, bodyText, jsonLd, crumbs }
    }
    // Blog detay API yoksa build'i düşürmemek için minimal ama geçerli SEO sayfası
    h1 = slug.replace(/-/g, ' ')
    title = `${h1} | Woontegra Blog`
    bodyText = `${h1}. Woontegra blog yazısı.`
    crumbs.push({ name: 'Blog', path: '/blog' }, { name: h1, path: route })
    jsonLd.push(breadcrumbSchema(crumbs))
    return { title, description, h1, bodyText, jsonLd, crumbs }
  }

  if (seoBase) {
    crumbs.push({ name: h1, path: route })
    if (route !== '/') jsonLd.push(breadcrumbSchema(crumbs))
    bodyText = `${h1}. ${description} Woontegra.`
    return { title, description, h1, bodyText, jsonLd, crumbs }
  }

  // Bilinmeyen public route — sitemap'ten geldiyse minimal içerik
  h1 = route.split('/').filter(Boolean).pop()?.replace(/-/g, ' ') || 'Woontegra'
  title = `${h1} | Woontegra`
  bodyText = `${h1}. Woontegra.`
  crumbs.push({ name: h1, path: route })
  jsonLd.push(breadcrumbSchema(crumbs))
  return { title, description, h1, bodyText, jsonLd, crumbs }
}

function renderHeaderLogo(model) {
  const boot = model.logoBoot
  const siteName = String(boot?.siteName || 'Woontegra').trim() || 'Woontegra'
  const src = boot ? buildPublicLogoUrl(boot.logo, boot.logoUpdatedAt) : ''
  const width = boot ? clampBootLogoWidth(boot.navbarLogoWidth) : 0
  if (src && width) {
    // Raw img HTML: React 19 renderToStaticMarkup otherwise emits <link rel=preload as=image>
    // for logo and races the homepage LCP AVIF preloads.
    const imgHtml =
      `<img class="woontegra-boot-logo block shrink-0 object-contain object-left"` +
      ` src="${escapeHtml(src)}" alt="${escapeHtml(siteName)}"` +
      ` width="${width}" height="${BOOT_LOGO_HEIGHT}" decoding="async"` +
      ` style="width:${width}px;height:auto;max-height:${BOOT_LOGO_HEIGHT}px;object-fit:contain;object-position:left center" />`
    return h('span', {
      className: 'woontegra-boot-logo-slot flex shrink-0 items-center',
      style: {
        width: `${width}px`,
        minWidth: `${width}px`,
        height: `${BOOT_LOGO_HEIGHT}px`,
      },
      dangerouslySetInnerHTML: { __html: imgHtml },
    })
  }
  return h('span', {
    className: 'woontegra-boot-logo-slot flex shrink-0 items-center',
    style: {
      width: `${BOOT_LOGO_WIDTH_DEFAULT}px`,
      minWidth: `${BOOT_LOGO_WIDTH_DEFAULT}px`,
      height: `${BOOT_LOGO_HEIGHT}px`,
    },
    'aria-hidden': true,
  })
}

function renderBody(model) {
  const home = model.isHome === true || model.route === '/'
  const boot = model.logoBoot
  const siteName = String(boot?.siteName || 'Woontegra').trim() || 'Woontegra'
  const logoWidth = boot ? clampBootLogoWidth(boot.navbarLogoWidth) : 0
  const headerLogo = renderHeaderLogo(model)
  const navItems = [
    { href: '/hakkimizda', label: 'Hakkımızda' },
    { href: '/yazilimlar', label: 'Yazılımlar' },
    { href: '/hizmetler', label: 'Hizmetler' },
    { href: '/iletisim', label: 'İletişim' },
  ]

  const header = h(
    'header',
    {
      className: 'woontegra-boot-header sticky top-0 z-[100] w-full border-b border-slate-100 bg-white',
      style: logoWidth
        ? { ['--woontegra-logo-w']: `${logoWidth}px` }
        : undefined,
    },
    h(
      'div',
      {
        className:
          'woontegra-boot-header-inner mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8',
      },
      h(
        'a',
        { href: '/', className: 'flex shrink-0 items-center gap-2', 'aria-label': `${siteName} Ana Sayfa` },
        headerLogo,
      ),
      h(
        'nav',
        { 'aria-label': 'Ana menü', className: 'hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex' },
        navItems.map((item) =>
          h(
            'a',
            {
              key: item.href,
              href: item.href,
              className:
                'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:text-slate-900',
            },
            item.label,
          ),
        ),
      ),
    ),
    h(
      'nav',
      {
        'aria-label': 'Mobil menü',
        className: 'flex flex-wrap items-center justify-center gap-1 px-4 py-2 lg:hidden',
      },
      navItems.map((item) =>
        h(
          'a',
          {
            key: `m-${item.href}`,
            href: item.href,
            className:
              'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:text-slate-900',
          },
          item.label,
        ),
      ),
    ),
  )

  const crumbTrail =
    Array.isArray(model.crumbs) && model.crumbs.length > 1
      ? h(
          'div',
          { className: 'mb-5 flex flex-wrap gap-2 text-sm text-slate-300' },
          model.crumbs.map((c, i) => {
            const isLast = i === model.crumbs.length - 1
            return h(
              Fragment,
              { key: `${c.path}-${i}` },
              i > 0 ? h('span', { className: 'text-slate-500' }, ' / ') : null,
              isLast
                ? h('span', { className: 'text-slate-200' }, c.name)
                : h('a', { href: c.path || '/', className: 'text-slate-400 hover:text-white' }, c.name),
            )
          }),
        )
      : null

  const hero = home
    ? h(
        'section',
        {
          className: 'woontegra-boot-hero relative w-full overflow-hidden bg-slate-900',
        },
        h(
          'div',
          {
            className: 'relative w-full overflow-hidden bg-slate-900 aspect-[3/1] max-[640px]:aspect-[9/16]',
          },
          h(
            'div',
            { className: 'woontegra-boot-spinner-wrap' },
            h('span', { className: 'woontegra-boot-spinner', 'aria-hidden': 'true' }),
          ),
        ),
        h(
          'div',
          { className: 'woontegra-boot-sr' },
          h(
            'div',
            { className: 'mx-auto flex h-full w-full max-w-7xl flex-col justify-center px-4 py-8 text-white sm:py-16' },
            h(
              'div',
              { className: 'mb-4 inline-block rounded-full bg-green-500/20 px-3 py-1.5' },
              h('span', { className: 'text-xs font-medium text-green-400' }, 'Woontegra Yazılım'),
            ),
            h(
              'h1',
              { className: 'mb-4 text-3xl font-semibold leading-tight text-white drop-shadow md:text-4xl lg:text-5xl' },
              model.h1,
            ),
            h(
              'p',
              { className: 'mb-6 max-w-xl text-base leading-relaxed text-gray-300 drop-shadow md:text-lg' },
              model.bodyText,
            ),
            h(
              'div',
              { className: 'flex flex-wrap gap-3' },
              h(
                'a',
                {
                  href: '/yazilimlar',
                  className:
                    'inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-6 py-2.5 text-sm font-medium text-white',
                },
                'Yazılımlar',
              ),
              h(
                'a',
                {
                  href: '/iletisim',
                  className:
                    'inline-flex items-center justify-center rounded-lg border border-white/30 px-6 py-2.5 text-sm font-medium text-white',
                },
                'İletişim',
              ),
            ),
          ),
        ),
      )
    : h(
        'section',
        {
          className:
            'woontegra-boot-inner-hero relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 py-12 md:py-16 lg:py-20',
        },
        h('div', {
          className:
            'pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_40%,rgba(34,197,94,0.15),transparent_55%)]',
        }),
        h(
          'div',
          { className: 'relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8' },
          h(
            'div',
            { className: 'grid max-w-4xl items-center gap-10 lg:gap-16' },
            h(
              'div',
              { className: 'text-white' },
              crumbTrail,
              h(
                'p',
                {
                  className:
                    'mb-4 inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-400',
                },
                'Woontegra',
              ),
              h(
                'h1',
                { className: 'text-3xl font-bold leading-tight tracking-tight text-white md:text-4xl lg:text-5xl' },
                model.h1,
              ),
              h(
                'p',
                { className: 'mt-5 max-w-xl text-base leading-relaxed text-slate-300 md:text-lg' },
                model.bodyText,
              ),
            ),
          ),
        ),
      )

  const hub = model.hubProducts
    ? h(
        'section',
        { className: 'border-b border-slate-200 bg-slate-50 py-10', 'aria-label': 'Woontegra ürünleri' },
        h(
          'div',
          { className: 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8' },
          h('h2', { className: 'text-sm font-semibold uppercase tracking-wide text-slate-500' }, 'Woontegra ürünleri'),
          h(
            'ul',
            { className: 'mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4' },
            SOFTWARE_ENTITY_HUB.map((product) =>
              h(
                'li',
                { key: product.path },
                h(
                  'a',
                  {
                    href: product.path,
                    className: 'block rounded-2xl border border-slate-200 bg-white p-5',
                  },
                  h('p', { className: 'text-base font-semibold text-slate-900' }, product.name),
                  h('p', { className: 'mt-2 text-sm leading-relaxed text-slate-600' }, product.description),
                ),
              ),
            ),
          ),
        ),
      )
    : null

  const content = h(
    'section',
    { className: 'mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8' },
    h(
      'p',
      { className: 'max-w-3xl text-base leading-relaxed text-slate-600' },
      'Woontegra — yazılım şirketi. Özel yazılım, e-ticaret ve dijital dönüşüm çözümleri geliştirir.',
    ),
    h(
      'ul',
      { className: 'mt-4 space-y-2 text-sm text-slate-600' },
      h('li', null, h('a', { href: '/yazilimlar', className: 'font-medium text-emerald-700 hover:text-emerald-800' }, 'Yazılımlar')),
      h('li', null, h('a', { href: '/hakkimizda', className: 'font-medium text-emerald-700 hover:text-emerald-800' }, 'Hakkımızda')),
      h('li', null, h('a', { href: '/iletisim', className: 'font-medium text-emerald-700 hover:text-emerald-800' }, 'İletişim')),
    ),
  )

  const footer = h(
    'footer',
    { className: 'border-t border-slate-200 bg-slate-900 text-slate-300' },
    h(
      'div',
      { className: 'mx-auto max-w-7xl px-4 py-12 sm:px-6' },
      h(
        'div',
        { className: 'grid gap-10 sm:grid-cols-2 lg:grid-cols-4' },
        h(
          'div',
          { className: 'sm:col-span-2 lg:col-span-1' },
          h('p', { className: 'text-lg font-semibold text-white' }, 'Woontegra'),
          h(
            'p',
            { className: 'mt-3 text-sm leading-relaxed text-slate-400' },
            'Yazılım şirketi — özel yazılım, güvenli ödeme ve merkezi lisans yönetimi.',
          ),
          h(
            'ul',
            { className: 'mt-5 flex flex-wrap items-center gap-2' },
            SOCIAL_PROFILES.map((profile) =>
              h(
                'li',
                { key: profile.url },
                h(
                  'a',
                  {
                    href: profile.url,
                    target: '_blank',
                    rel: 'noopener noreferrer',
                    'aria-label': `Woontegra ${profile.label}`,
                    title: profile.label,
                    className:
                      'inline-flex h-10 items-center justify-center rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300',
                  },
                  profile.label,
                ),
              ),
            ),
          ),
        ),
      ),
      h(
        'div',
        {
          className:
            'mt-10 flex flex-col gap-2 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between',
        },
        h('p', null, `© ${new Date().getFullYear()} Woontegra. Tüm hakları saklıdır.`),
        h('p', null, 'www.woontegra.com'),
      ),
    ),
  )

  return renderToStaticMarkup(
    h(
      'div',
      { className: 'woontegra-boot-shell flex min-h-screen flex-col bg-white' },
      header,
      h('main', { className: 'flex-1' }, hero, hub, content),
      footer,
    ),
  )
}

function buildHeadExtras(model, route) {
  const canonical = siteUrl(route)
  const ogImage = `${SITE}/images/woontegra-logo.svg`
  const jsonLdTags = model.jsonLd
    .map(
      (data) =>
        `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`,
    )
    .join('\n')

  return [
    `<title>${escapeHtml(model.title)}</title>`,
    `<meta name="description" content="${escapeHtml(model.description)}" />`,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Woontegra" />`,
    `<meta property="og:title" content="${escapeHtml(model.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(model.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(model.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(model.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
    ...(Array.isArray(model.lcpLinks) ? model.lcpLinks.map((link) => serializeLcpPreloadLink(link)) : []),
    jsonLdTags,
  ]
    .filter(Boolean)
    .join('\n')
}

function injectIntoShell(shellHtml, model, route, bodyHtml) {
  let html = scrubAdminPreloads(shellHtml)

  // Replace default title/description/canonical if present
  html = html.replace(/<title>[^<]*<\/title>/i, '')
  html = html.replace(/<meta\s+name="description"[^>]*>\s*/i, '')
  html = html.replace(/<link\s+rel="canonical"[^>]*>\s*/i, '')

  const headExtras = buildHeadExtras(model, route)
  const bootScript = serializePublicBootScript(model.logoBoot)
  if (!html.includes('</head>')) throw new Error('Shell HTML missing </head>')
  html = html.replace('</head>', `${headExtras}\n${bootScript}\n</head>`)

  if (!html.includes('<div id="root"></div>')) {
    throw new Error('Shell HTML missing empty #root')
  }
  html = html.replace('<div id="root"></div>', `<div id="root">${bodyHtml}</div>`)

  return html
}

async function main() {
  if (!fs.existsSync(DIST)) {
    throw new Error('dist/ bulunamadı — önce vite build çalıştırın')
  }

  const shellPath = path.join(DIST, 'index.html')
  const spaShell = fs.readFileSync(shellPath, 'utf8')
  const routes = collectRoutes()
  // Write `/` last so index.html is the home snapshot
  const ordered = [...routes.filter((r) => r !== '/'), ...routes.filter((r) => r === '/')]
  console.log(`[prerender] browserless — ${ordered.length} route (API: ${API_BASE})`)

  const cache = {}
  const logoBoot = extractPublicLogoBoot(unwrapData(await fetchJson('/settings')))
  if (!logoBoot?.logo) {
    throw new Error('public /settings logo yok — grafik header logo üretilemedi')
  }
  console.log(`[prerender] public logo boot: ${logoBoot.logo}`)
  let ok = 0
  const critical = new Set([
    '/',
    '/hakkimizda',
    '/iletisim',
    '/yazilimlar',
    '/yazilimlar/bilirkisi-hesap',
    '/yazilimlar/muvekkil-kasa-defteri',
    '/yazilimlar/kooperatif-yonetim-yazilimi',
    '/yazilimlar/sifre-kasasi',
    '/yazilimlar/aktuerya-hesaplama',
    '/yazilimlar/avukat-siteleri',
  ])

  for (const route of ordered) {
    try {
      const model = await resolvePageModel(route, cache)
      if (!model.h1?.trim() || !model.title?.trim()) {
        throw new Error('eksik title/h1')
      }
      if (critical.has(route) && !/woontegra/i.test(`${model.title} ${model.bodyText} ${model.h1}`)) {
        throw new Error('kritik sayfada Woontegra metni yok')
      }
      const bodyHtml = renderBody({ ...model, isHome: route === '/', route, logoBoot })
      // Always start from pristine SPA shell for asset tags
      const html = injectIntoShell(spaShell, { ...model, logoBoot }, route, bodyHtml)
      if (!/<h1[\s>]/i.test(html)) throw new Error('H1 yazılamadı')
      const out = outputPathForRoute(route)
      fs.mkdirSync(path.dirname(out), { recursive: true })
      fs.writeFileSync(out, html, 'utf8')
      ok += 1
      console.log(`[prerender] OK ${route}`)
    } catch (err) {
      console.error(`[prerender] FAIL ${route}:`, err instanceof Error ? err.message : err)
      if (critical.has(route)) throw err
      // Non-critical: still fail build to avoid empty crawler pages
      throw err
    }
  }

  console.log(`[prerender] tamamlandı — ${ok}/${ordered.length} (browserless)`)
}

main().catch((err) => {
  console.error('[prerender]', err)
  process.exit(1)
})
