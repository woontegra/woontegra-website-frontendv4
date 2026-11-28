function toString(v: unknown, fallback = ''): string {
  if (v == null) return fallback
  return String(v).trim() || fallback
}

function toNullableString(v: unknown): string | null {
  const s = toString(v)
  return s || null
}

function toNumber(v: unknown, fallback = 0): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function toBool(v: unknown, fallback = false): boolean {
  if (v === true || v === false) return v
  if (v === 'true') return true
  if (v === 'false') return false
  return fallback
}

export type AdminOrderListItem = {
  id: string
  orderNo: string
  customerName: string
  customerEmail: string
  productSummary: string
  itemCount: number
  total: number
  currency: string
  status: string
  paymentProvider: string
  paymentMethod?: string
  paymentStatus: string | null
  paytrTransactionStatus?: string | null
  hasPaytrTransactionRecord?: boolean
  adminNote?: string | null
  paidAt?: string | null
  paymentConfirmedAt?: string | null
  createdAt: string
  /** complete | pending_info | failed | not_sent — ödeme sonrası teslimat durumu */
  deliveryEmailStatus?: string | null
}

export type AdminOrderListParams = {
  status?: string
  email?: string
  orderNo?: string
  customerQuery?: string
  paymentProvider?: string
  paymentStatus?: string
  dateFrom?: string
  dateTo?: string
  take?: number
  skip?: number
}

export type AdminOrderItem = {
  id: string
  productId: string | null
  productName: string
  productSlug: string | null
  unitPrice: number
  quantity: number
  total: number
  downloadUrl: string | null
  licenseRequired?: boolean
  licenseServerUnitsNotified?: number
  licenseServerLastError?: string | null
}

export type AdminPaymentTransaction = {
  id: string
  merchantOid: string
  status: string
  amount: number
  currency: string
  createdAt: string
  updatedAt: string
}

export type AdminOrderLicense = {
  id: string
  licenseKey: string
  status: string
  productName: string
  customerEmail: string
  maxDevices: number
  activatedDevicesCount: number
  lastValidatedAt: string | null
  expiresAt: string | null
}

export type AdminOrderLegalSnapshot = {
  id: string
  documentType: string
  title: string
  content: string
  version: number
  acceptedAt: string
  ipAddress: string | null
  userAgent: string | null
}

export type AdminOrderLegalArchiveFile = {
  id: string
  packageNo: string
  documentType: string | null
  fileCategory: string
  title: string
  fileName: string
  mimeType: string
  size: number
  sha256: string
  acceptanceCode: string | null
  version: number | null
  generatedAt: string
}

export type AdminOrderDetail = {
  id: string
  orderNo: string
  status: string
  orderStatusLabel?: string
  paymentProvider: string
  paymentMethod?: string
  paymentStatus?: string | null
  paymentStatusLabel?: string
  paytrTransactionStatus?: string | null
  subtotal: number
  total: number
  couponCodeSnapshot?: string | null
  couponCampaignSlugSnapshot?: string | null
  couponCampaignNameSnapshot?: string | null
  couponDiscountTypeSnapshot?: string | null
  couponDiscountValueSnapshot?: number | null
  couponDiscountAmount?: number | null
  currency: string
  paidAt: string | null
  bankTransferPaymentDate: string | null
  bankTransferAdminNote: string | null
  bankTransferReference: string | null
  paymentConfirmedAt: string | null
  paymentConfirmedByEmail: string | null
  downloadEmailSentAt: string | null
  deliveryEmailResentAt: string | null
  deliveryEmailResendCount: number
  deliveryEmailStatus?: 'not_sent' | 'pending_info' | 'complete' | 'failed'
  deliveryEmailStatusLabel?: string
  saasDeliveryStatus?: {
    paymentReceived: boolean
    saasAccessCreated: boolean
    saasAccessPending: boolean
    saasProvisionFailed: boolean
    activationEmailSent: boolean
    pendingInfoEmailSent: boolean
  } | null
  /** KoopPlus SaaS: Gönderildi / Hata / Bekliyor (ürün yoksa null) */
  koopplusSyncStatus?: {
    status: 'sent' | 'error' | 'pending'
    label: 'Gönderildi' | 'Hata' | 'Bekliyor'
    lastError: string | null
    lastNotifiedAt: string | null
  } | null
  hasKoopplusLicenseKey?: boolean
  canRetryDigitalDelivery?: boolean
  digitalDeliveryEmailAlert?: string | null
  preInfoAcceptedAt: string | null
  distanceSalesAcceptedAt: string | null
  kvkkReadAt: string | null
  softwareLicenseAcceptedAt: string | null
  saasSubscriptionAcceptedAt: string | null
  digitalProductWaiverAcceptedAt: string | null
  digitalServiceWaiverAcceptedAt: string | null
  legalCartProductTypes: string | null
  marketingConsentAt: string | null
  explicitConsentAt: string | null
  acceptedIp: string | null
  acceptedUserAgent: string | null
  createdAt: string
  updatedAt: string
  adminNote?: string | null
  mkSaasPurchaseContext?: string | null
  mkSaasPurchaseMusteriNo?: string | null
  mkSaasPurchaseBuroAdi?: string | null
  mkSaasPurchasePreviousEndDate?: string | null
  mkSaasPurchaseNewEndDate?: string | null
  customer: {
    customerName: string
    customerEmail: string
    customerPhone: string | null
    billingType: string | null
    taxOffice: string | null
    taxNumber: string | null
    companyName: string | null
    billingCity: string | null
    billingDistrict: string | null
    billingAddress: string | null
  }
  items: AdminOrderItem[]
  paymentTransactions: AdminPaymentTransaction[]
  legalSnapshots: AdminOrderLegalSnapshot[]
  legalArchiveFiles: AdminOrderLegalArchiveFile[]
  licenses?: AdminOrderLicense[]
}

export type AdminOrderUpdateBody = {
  status?: string
  paymentTransactionStatus?: string
  adminNote?: string | null
}

export type AdminOrderLicensePatchBody = {
  status?: 'ACTIVE' | 'DISABLED'
  resetActivations?: boolean
  maxDevices?: number
}

export function normalizeAdminOrderListItem(raw: unknown): AdminOrderListItem | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  const id = toString(row.id)
  if (!id) return null
  return {
    id,
    orderNo: toString(row.orderNo),
    customerName: toString(row.customerName),
    customerEmail: toString(row.customerEmail),
    productSummary: toString(row.productSummary, '—'),
    itemCount: toNumber(row.itemCount, 1),
    total: toNumber(row.total),
    currency: toString(row.currency, 'TRY') || 'TRY',
    status: toString(row.status, 'PENDING'),
    paymentProvider: toString(row.paymentProvider),
    paymentMethod: row.paymentMethod == null ? undefined : toString(row.paymentMethod),
    paymentStatus: row.paymentStatus == null ? null : toString(row.paymentStatus),
    paytrTransactionStatus:
      row.paytrTransactionStatus == null ? undefined : toString(row.paytrTransactionStatus),
    hasPaytrTransactionRecord: toBool(row.hasPaytrTransactionRecord, false),
    adminNote: toNullableString(row.adminNote),
    paidAt: toNullableString(row.paidAt),
    paymentConfirmedAt: toNullableString(row.paymentConfirmedAt),
    createdAt: toString(row.createdAt),
    deliveryEmailStatus: toNullableString(row.deliveryEmailStatus),
  }
}

export function normalizeAdminOrderList(raw: unknown): AdminOrderListItem[] {
  if (!Array.isArray(raw)) return []
  return raw.map(normalizeAdminOrderListItem).filter((x): x is AdminOrderListItem => x !== null)
}

function normalizeOrderItem(raw: unknown, index: number): AdminOrderItem | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  return {
    id: toString(row.id, `item-${index}`),
    productId: row.productId == null ? null : toString(row.productId),
    productName: toString(row.productName),
    productSlug: row.productSlug == null ? null : toString(row.productSlug),
    unitPrice: toNumber(row.unitPrice),
    quantity: toNumber(row.quantity, 1),
    total: toNumber(row.total),
    downloadUrl: row.downloadUrl == null ? null : toString(row.downloadUrl),
    licenseRequired: toBool(row.licenseRequired, false),
    licenseServerUnitsNotified:
      typeof row.licenseServerUnitsNotified === 'number' ? row.licenseServerUnitsNotified : undefined,
    licenseServerLastError: row.licenseServerLastError == null ? null : toString(row.licenseServerLastError),
  }
}

function normalizePaymentTx(raw: unknown, index: number): AdminPaymentTransaction | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  return {
    id: toString(row.id, `tx-${index}`),
    merchantOid: toString(row.merchantOid),
    status: toString(row.status),
    amount: toNumber(row.amount),
    currency: toString(row.currency, 'TRY') || 'TRY',
    createdAt: toString(row.createdAt),
    updatedAt: toString(row.updatedAt),
  }
}

function normalizeOrderLicense(raw: unknown, index: number): AdminOrderLicense | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  return {
    id: toString(row.id, `lic-${index}`),
    licenseKey: toString(row.licenseKey),
    status: toString(row.status),
    productName: toString(row.productName),
    customerEmail: toString(row.customerEmail),
    maxDevices: toNumber(row.maxDevices, 1),
    activatedDevicesCount: toNumber(row.activatedDevicesCount),
    lastValidatedAt: toNullableString(row.lastValidatedAt),
    expiresAt: toNullableString(row.expiresAt),
  }
}

function normalizeLegalSnapshot(raw: unknown, index: number): AdminOrderLegalSnapshot | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  return {
    id: toString(row.id, `snap-${index}`),
    documentType: toString(row.documentType),
    title: toString(row.title),
    content: toString(row.content),
    version: toNumber(row.version, 1),
    acceptedAt: toString(row.acceptedAt),
    ipAddress: toNullableString(row.ipAddress),
    userAgent: toNullableString(row.userAgent),
  }
}

function normalizeLegalArchiveFile(raw: unknown, index: number): AdminOrderLegalArchiveFile | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  return {
    id: toString(row.id, `archive-${index}`),
    packageNo: toString(row.packageNo),
    documentType: row.documentType == null ? null : toString(row.documentType),
    fileCategory: toString(row.fileCategory),
    title: toString(row.title),
    fileName: toString(row.fileName),
    mimeType: toString(row.mimeType),
    size: toNumber(row.size),
    sha256: toString(row.sha256),
    acceptanceCode: toNullableString(row.acceptanceCode),
    version: typeof row.version === 'number' ? row.version : null,
    generatedAt: toString(row.generatedAt),
  }
}

export function normalizeAdminOrderDetail(raw: unknown): AdminOrderDetail | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  const id = toString(row.id)
  if (!id) return null

  const customerRaw = (row.customer as Record<string, unknown>) ?? {}
  const itemsRaw = Array.isArray(row.items) ? row.items : []
  const txRaw = Array.isArray(row.paymentTransactions) ? row.paymentTransactions : []
  const licRaw = Array.isArray(row.licenses) ? row.licenses : []
  const snapRaw = Array.isArray(row.legalSnapshots) ? row.legalSnapshots : []
  const archiveRaw = Array.isArray(row.legalArchiveFiles) ? row.legalArchiveFiles : []

  return {
    id,
    orderNo: toString(row.orderNo),
    status: toString(row.status, 'PENDING'),
    orderStatusLabel: row.orderStatusLabel == null ? undefined : toString(row.orderStatusLabel),
    paymentProvider: toString(row.paymentProvider),
    paymentMethod: row.paymentMethod == null ? undefined : toString(row.paymentMethod),
    paymentStatus: row.paymentStatus == null ? null : toString(row.paymentStatus),
    paymentStatusLabel: row.paymentStatusLabel == null ? undefined : toString(row.paymentStatusLabel),
    paytrTransactionStatus:
      row.paytrTransactionStatus == null ? undefined : toString(row.paytrTransactionStatus),
    subtotal: toNumber(row.subtotal),
    total: toNumber(row.total),
    couponCodeSnapshot: toNullableString(row.couponCodeSnapshot),
    couponCampaignSlugSnapshot: toNullableString(row.couponCampaignSlugSnapshot),
    couponCampaignNameSnapshot: toNullableString(row.couponCampaignNameSnapshot),
    couponDiscountTypeSnapshot: toNullableString(row.couponDiscountTypeSnapshot),
    couponDiscountValueSnapshot:
      row.couponDiscountValueSnapshot == null ? null : toNumber(row.couponDiscountValueSnapshot),
    couponDiscountAmount: row.couponDiscountAmount == null ? null : toNumber(row.couponDiscountAmount),
    currency: toString(row.currency, 'TRY') || 'TRY',
    paidAt: toNullableString(row.paidAt),
    bankTransferPaymentDate: toNullableString(row.bankTransferPaymentDate),
    bankTransferAdminNote: toNullableString(row.bankTransferAdminNote),
    bankTransferReference: toNullableString(row.bankTransferReference),
    paymentConfirmedAt: toNullableString(row.paymentConfirmedAt),
    paymentConfirmedByEmail: toNullableString(row.paymentConfirmedByEmail),
    downloadEmailSentAt: toNullableString(row.downloadEmailSentAt),
    deliveryEmailResentAt: toNullableString(row.deliveryEmailResentAt),
    deliveryEmailResendCount: toNumber(row.deliveryEmailResendCount),
    deliveryEmailStatus:
      row.deliveryEmailStatus === 'not_sent' ||
      row.deliveryEmailStatus === 'pending_info' ||
      row.deliveryEmailStatus === 'complete' ||
      row.deliveryEmailStatus === 'failed'
        ? row.deliveryEmailStatus
        : undefined,
    deliveryEmailStatusLabel:
      row.deliveryEmailStatusLabel == null ? undefined : toString(row.deliveryEmailStatusLabel),
    saasDeliveryStatus: (() => {
      const raw = row.saasDeliveryStatus
      if (!raw || typeof raw !== 'object') return null
      const s = raw as Record<string, unknown>
      return {
        paymentReceived: s.paymentReceived === true,
        saasAccessCreated: s.saasAccessCreated === true,
        saasAccessPending: s.saasAccessPending === true,
        saasProvisionFailed: s.saasProvisionFailed === true,
        activationEmailSent: s.activationEmailSent === true,
        pendingInfoEmailSent: s.pendingInfoEmailSent === true,
      }
    })(),
    koopplusSyncStatus: (() => {
      const raw = row.koopplusSyncStatus
      if (!raw || typeof raw !== 'object') return null
      const s = raw as Record<string, unknown>
      const status =
        s.status === 'sent' || s.status === 'error' || s.status === 'pending' ? s.status : null
      if (!status) return null
      const label =
        s.label === 'Gönderildi' || s.label === 'Hata' || s.label === 'Bekliyor'
          ? s.label
          : status === 'sent'
            ? 'Gönderildi'
            : status === 'error'
              ? 'Hata'
              : 'Bekliyor'
      return {
        status,
        label,
        lastError: toNullableString(s.lastError),
        lastNotifiedAt: toNullableString(s.lastNotifiedAt),
      }
    })(),
    hasKoopplusLicenseKey: row.hasKoopplusLicenseKey === true,
    canRetryDigitalDelivery:
      row.canRetryDigitalDelivery === true ? true : row.canRetryDigitalDelivery === false ? false : undefined,
    digitalDeliveryEmailAlert: toNullableString(row.digitalDeliveryEmailAlert),
    preInfoAcceptedAt: toNullableString(row.preInfoAcceptedAt),
    distanceSalesAcceptedAt: toNullableString(row.distanceSalesAcceptedAt),
    kvkkReadAt: toNullableString(row.kvkkReadAt),
    softwareLicenseAcceptedAt: toNullableString(row.softwareLicenseAcceptedAt),
    saasSubscriptionAcceptedAt: toNullableString(row.saasSubscriptionAcceptedAt),
    digitalProductWaiverAcceptedAt: toNullableString(row.digitalProductWaiverAcceptedAt),
    digitalServiceWaiverAcceptedAt: toNullableString(row.digitalServiceWaiverAcceptedAt),
    legalCartProductTypes: toNullableString(row.legalCartProductTypes),
    marketingConsentAt: toNullableString(row.marketingConsentAt),
    explicitConsentAt: toNullableString(row.explicitConsentAt),
    acceptedIp: toNullableString(row.acceptedIp),
    acceptedUserAgent: toNullableString(row.acceptedUserAgent),
    createdAt: toString(row.createdAt),
    updatedAt: toString(row.updatedAt),
    adminNote: toNullableString(row.adminNote),
    mkSaasPurchaseContext: toNullableString(row.mkSaasPurchaseContext),
    mkSaasPurchaseMusteriNo: toNullableString(row.mkSaasPurchaseMusteriNo),
    mkSaasPurchaseBuroAdi: toNullableString(row.mkSaasPurchaseBuroAdi),
    mkSaasPurchasePreviousEndDate: toNullableString(row.mkSaasPurchasePreviousEndDate),
    mkSaasPurchaseNewEndDate: toNullableString(row.mkSaasPurchaseNewEndDate),
    customer: {
      customerName: toString(customerRaw.customerName),
      customerEmail: toString(customerRaw.customerEmail),
      customerPhone: toNullableString(customerRaw.customerPhone),
      billingType: toNullableString(customerRaw.billingType),
      taxOffice: toNullableString(customerRaw.taxOffice),
      taxNumber: toNullableString(customerRaw.taxNumber),
      companyName: toNullableString(customerRaw.companyName),
      billingCity: toNullableString(customerRaw.billingCity),
      billingDistrict: toNullableString(customerRaw.billingDistrict),
      billingAddress: toNullableString(customerRaw.billingAddress),
    },
    items: itemsRaw
      .map(normalizeOrderItem)
      .filter((x): x is AdminOrderItem => x !== null),
    paymentTransactions: txRaw
      .map(normalizePaymentTx)
      .filter((x): x is AdminPaymentTransaction => x !== null),
    legalSnapshots: snapRaw
      .map(normalizeLegalSnapshot)
      .filter((x): x is AdminOrderLegalSnapshot => x !== null),
    legalArchiveFiles: archiveRaw
      .map(normalizeLegalArchiveFile)
      .filter((x): x is AdminOrderLegalArchiveFile => x !== null),
    licenses: licRaw
      .map(normalizeOrderLicense)
      .filter((x): x is AdminOrderLicense => x !== null),
  }
}

export type AdminPaymentRow = {
  orderId: string
  orderNo: string
  customerName: string
  customerEmail: string
  total: number
  currency: string
  paymentProvider: string
  paymentMethod?: string
  paymentStatus: string | null
  paytrTransactionStatus?: string | null
  orderStatus: string
  merchantOid?: string
  transactionStatus?: string
  paidAt?: string | null
  createdAt: string
}

export function ordersToPaymentRows(orders: AdminOrderListItem[]): AdminPaymentRow[] {
  return orders.map((o) => ({
    orderId: o.id,
    orderNo: o.orderNo,
    customerName: o.customerName,
    customerEmail: o.customerEmail,
    total: o.total,
    currency: o.currency,
    paymentProvider: o.paymentProvider,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    paytrTransactionStatus: o.paytrTransactionStatus,
    orderStatus: o.status,
    paidAt: o.paidAt,
    createdAt: o.createdAt,
  }))
}

export type DashboardSalesStats = {
  totalOrders: number
  pendingPayment: number
  paidOrders: number
  bankTransferPending: number
  licenseRecords: number
  monthlyRevenue: number
  monthlyCurrency: string
}

export function computeDashboardStats(
  orders: AdminOrderListItem[],
  licenseRecordCount: number,
): DashboardSalesStats {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  let pendingPayment = 0
  let paidOrders = 0
  let bankTransferPending = 0
  let monthlyRevenue = 0
  let monthlyCurrency = 'TRY'

  for (const o of orders) {
    const st = o.status.toUpperCase()
    if (st === 'PENDING') pendingPayment += 1
    if (st === 'PAID' || st === 'PROCESSING') paidOrders += 1

    const ps = (o.paymentStatus ?? '').toUpperCase()
    const bank =
      o.paymentProvider.toUpperCase().includes('BANK') ||
      o.paymentMethod?.toUpperCase().includes('BANK') ||
      ps === 'WAITING_BANK_TRANSFER'
    if (st === 'PENDING' && bank) bankTransferPending += 1

    if ((st === 'PAID' || st === 'PROCESSING') && o.createdAt) {
      const created = new Date(o.createdAt)
      if (created >= monthStart) {
        monthlyRevenue += o.total
        monthlyCurrency = o.currency || monthlyCurrency
      }
    }
  }

  return {
    totalOrders: orders.length,
    pendingPayment,
    paidOrders,
    bankTransferPending,
    licenseRecords: licenseRecordCount,
    monthlyRevenue,
    monthlyCurrency,
  }
}
