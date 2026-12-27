/** کلیدهای یکپارچه React Query */

export const queryKeys = {
  auth: {
    me: () => ["auth", "me"] as const,
  },
  shop: {
    products: (params?: { category?: string; search?: string }) =>
      ["shop", "products", params ?? {}] as const,
    product: (slug: string) => ["shop", "product", slug] as const,
    reviewEligibility: (slug: string) =>
      ["shop", "product", slug, "review-eligibility"] as const,
    categories: () => ["shop", "categories"] as const,
    exchangeRates: () => ["shop", "exchangeRates"] as const,
    settings: () => ["shop", "settings"] as const,
    banners: () => ["shop", "banners"] as const,
  },
  posts: {
    list: () => ["posts", "list"] as const,
    detail: (slug: string) => ["posts", slug] as const,
  },
  user: {
    profile: () => ["user", "profile"] as const,
    orders: () => ["user", "orders"] as const,
    order: (orderNumber: string) => ["user", "order", orderNumber] as const,
    wallet: () => ["user", "wallet"] as const,
    cart: () => ["user", "cart"] as const,
    tickets: () => ["user", "tickets"] as const,
    ticket: (id: number | string) => ["user", "ticket", id] as const,
    ticketMessages: (id: number | string) =>
      ["user", "ticket", id, "messages"] as const,
    supplierApplications: () => ["user", "supplier-applications"] as const,
  },
  supplier: {
    dashboard: () => ["supplier", "dashboard"] as const,
    orders: () => ["supplier", "orders"] as const,
    settlements: () => ["supplier", "settlements"] as const,
    products: () => ["supplier", "products"] as const,
    product: (id: number | string) => ["supplier", "product", id] as const,
    settings: () => ["supplier", "settings"] as const,
    analytics: () => ["supplier", "analytics"] as const,
  },
  admin: {
    dashboard: () => ["admin", "dashboard"] as const,
    orders: () => ["admin", "orders"] as const,
    order: (orderNumber: string) => ["admin", "order", orderNumber] as const,
    products: () => ["admin", "products"] as const,
    productsPending: () => ["admin", "products", "pending"] as const,
    purchaseList: () => ["admin", "purchase-list"] as const,
    product: (id: number | string) => ["admin", "product", id] as const,
    brands: () => ["admin", "brands"] as const,
    categories: () => ["admin", "categories"] as const,
    tags: () => ["admin", "tags"] as const,
    banners: () => ["admin", "banners"] as const,
    banner: (id: number | string) => ["admin", "banner", id] as const,
    posts: () => ["admin", "posts"] as const,
    reviews: () => ["admin", "reviews"] as const,
    flashSales: () => ["admin", "flashSales"] as const,
    discountCodes: () => ["admin", "discountCodes"] as const,
    users: () => ["admin", "users"] as const,
    user: (id: number | string) => ["admin", "user", id] as const,
    attributes: () => ["admin", "attributes"] as const,
    withdrawals: () => ["admin", "withdrawals"] as const,
    suppliers: () => ["admin", "suppliers"] as const,
    supplier: (id: number | string) => ["admin", "supplier", id] as const,
    parties: () => ["admin", "parties"] as const,
    party: (id: number | string) => ["admin", "party", id] as const,
    tickets: () => ["admin", "tickets"] as const,
    permissions: () => ["admin", "permissions"] as const,
    roles: () => ["admin", "roles"] as const,
    locations: () => ["admin", "locations"] as const,
    shipments: () => ["admin", "shipments"] as const,
    auditLogs: () => ["admin", "auditLogs"] as const,
    settings: () => ["admin", "settings"] as const,
    cacheSettings: () => ["admin", "cache-settings"] as const,
    notificationSettings: () => ["admin", "notification-settings"] as const,
    marketPrices: () => ["admin", "marketPrices"] as const,
    analytics: () => ["admin", "analytics"] as const,
    priceEditorProduct: (id: number | string) =>
      ["admin", "price-editor", "product", String(id)] as const,
    productPriceHistory: (id: number | string, days: number) =>
      ["admin", "product", id, "price-history", days] as const,
    posProductPriceHistory: (id: number | string) =>
      ["admin", "pos", "product", id, "price-history"] as const,
    posProducts: (q: string) => ["admin", "pos", "products", q] as const,
    posCustomers: (q: string) => ["admin", "pos", "customers", q] as const,
    posOrders: (params?: Record<string, unknown>) =>
      ["admin", "pos", "orders", params ?? {}] as const,
    posOrder: (id: number | string) => ["admin", "pos", "order", id] as const,
    posOrderRevisions: (id: number | string) =>
      ["admin", "pos", "order", id, "revisions"] as const,
    // ─── حسابداری و مالی (فازهای ۲-۷ نقشه راه) ───
    accounting: {
      trialBalance: () => ["admin", "accounting", "trialBalance"] as const,
      profitLoss: (params?: Record<string, unknown>) =>
        ["admin", "accounting", "profitLoss", params ?? {}] as const,
      balanceSheet: (params?: Record<string, unknown>) =>
        ["admin", "accounting", "balanceSheet", params ?? {}] as const,
      generalLedger: (params?: Record<string, unknown>) =>
        ["admin", "accounting", "generalLedger", params ?? {}] as const,
      cashFlow: (params?: Record<string, unknown>) =>
        ["admin", "accounting", "cashFlow", params ?? {}] as const,
    },
    inventory: {
      valuation: () => ["admin", "inventory", "valuation"] as const,
      movements: (params?: Record<string, unknown>) =>
        ["admin", "inventory", "movements", params ?? {}] as const,
      stockCounts: () => ["admin", "inventory", "stockCounts"] as const,
    },
    tax: {
      report: (params?: Record<string, unknown>) =>
        ["admin", "tax", "report", params ?? {}] as const,
    },
    proformas: () => ["admin", "proformas"] as const,
    purchaseOrders: () => ["admin", "purchaseOrders"] as const,
    purchaseOrder: (id: number | string) => ["admin", "purchaseOrders", "detail", id] as const,
    bankAccounts: () => ["admin", "bankAccounts"] as const,
    bankTransactions: (accountId: number | string) =>
      ["admin", "bankTransactions", accountId] as const,
    posShifts: {
      current: () => ["admin", "posShifts", "current"] as const,
    },
    installments: (params?: Record<string, unknown>) =>
      ["admin", "installments", params ?? {}] as const,
    adjustmentNotes: (orderNumber: string) =>
      ["admin", "adjustmentNotes", orderNumber] as const,
  },
} as const;
