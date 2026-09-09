/**
 * ذخیره در حافظه — وقتی DATABASE_URL تنظیم نشده یا fallback
 */
import { MOCK_CATEGORY_TREE } from "@/data/mock-categories";
import type { Category } from "@/types/models";
import {
  ADMIN_DASHBOARD_STATS,
  MOCK_ADMIN_ORDERS,
  MOCK_ADMIN_USERS,
  MOCK_ATTRIBUTES,
  MOCK_SHIPPING_RULES,
  type MockAttributeValueRow,
  type MockShippingRule,
  MOCK_BANNERS,
  MOCK_BLOG_POSTS,
  MOCK_BRANDS,
  MOCK_FLASH_SALES,
  MOCK_DISCOUNT_CODES,
  MOCK_REVIEWS,
  MOCK_SETTLEMENTS,
  MOCK_SUPPLIER_APPLICATIONS,
  MOCK_SUPPLIER_ORDERS,
  MOCK_SUPPLIER_PRODUCTS,
  MOCK_SUPPLIER_SETTINGS as SUPPLIER_SETTINGS_INIT,
  MOCK_SUPPLIER_TICKETS,
  MOCK_TAGS,
  MOCK_TICKET_MESSAGES,
  MOCK_TICKETS,
  MOCK_WALLET,
  MOCK_WITHDRAWALS,
  MOCK_PERMISSIONS,
  MOCK_ROLES,
  MOCK_LOCATIONS,
  MOCK_SHIPMENTS,
  MOCK_AUDIT_LOGS,
  type MockAuditLog,
  type MockLocation,
  type MockOrderRow,
  type MockPermission,
  type MockRole,
  type MockShipment,
  type MockSettlement,
  type MockSupplierApplication,
  type MockSupplierProduct,
  type MockTicket,
  type MockTicketMessage,
  type MockWithdrawal,
} from "@/data/mock-panel-data";

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export const mem = {
  supplierSettings: clone(SUPPLIER_SETTINGS_INIT),
  supplierProducts: clone(MOCK_SUPPLIER_PRODUCTS) as MockSupplierProduct[],
  supplierOrders: clone(MOCK_SUPPLIER_ORDERS) as MockOrderRow[],
  supplierSettlements: clone(MOCK_SETTLEMENTS) as MockSettlement[],
  supplierTickets: clone(MOCK_SUPPLIER_TICKETS) as MockTicket[],
  tickets: clone(MOCK_TICKETS) as MockTicket[],
  ticketMessages: clone(MOCK_TICKET_MESSAGES) as Record<
    number,
    MockTicketMessage[]
  >,
  wallet: clone(MOCK_WALLET),
  withdrawals: clone(MOCK_WITHDRAWALS) as MockWithdrawal[],
  supplierApplications: clone(
    MOCK_SUPPLIER_APPLICATIONS
  ) as MockSupplierApplication[],
  brands: clone(MOCK_BRANDS),
  tags: clone(MOCK_TAGS),
  banners: clone(MOCK_BANNERS),
  blogPosts: clone(MOCK_BLOG_POSTS),
  flashSales: clone(MOCK_FLASH_SALES),
  discountCodes: clone(MOCK_DISCOUNT_CODES),
  attributes: clone(MOCK_ATTRIBUTES),
  reviews: clone(MOCK_REVIEWS),
  adminOrders: clone(MOCK_ADMIN_ORDERS),
  adminUsers: clone(MOCK_ADMIN_USERS),
  adminDashboard: clone(ADMIN_DASHBOARD_STATS),
  permissions: clone(MOCK_PERMISSIONS) as MockPermission[],
  roles: clone(MOCK_ROLES) as MockRole[],
  locations: clone(MOCK_LOCATIONS) as MockLocation[],
  shipments: clone(MOCK_SHIPMENTS) as MockShipment[],
  auditLogs: clone(MOCK_AUDIT_LOGS) as MockAuditLog[],
  attributeValues: {
    1: [
      {
        id: 1,
        attribute_id: 1,
        value: "250g",
        label: "۲۵۰ گرم",
        price_delta: 0,
        sort_order: 1,
      },
      {
        id: 2,
        attribute_id: 1,
        value: "500g",
        label: "۵۰۰ گرم",
        price_delta: 35_000,
        sort_order: 2,
      },
      {
        id: 3,
        attribute_id: 1,
        value: "1kg",
        label: "۱ کیلو",
        price_delta: 90_000,
        sort_order: 3,
      },
    ],
    2: [
      {
        id: 4,
        attribute_id: 2,
        value: "light",
        label: "لایت",
        price_delta: 0,
        sort_order: 1,
      },
      {
        id: 5,
        attribute_id: 2,
        value: "medium",
        label: "مدیوم",
        price_delta: 0,
        sort_order: 2,
      },
      {
        id: 6,
        attribute_id: 2,
        value: "dark",
        label: "دارک",
        price_delta: 0,
        sort_order: 3,
      },
      {
        id: 7,
        attribute_id: 2,
        value: "extra-dark",
        label: "خیلی تیره",
        price_delta: 0,
        sort_order: 4,
      },
    ],
  } as Record<number, MockAttributeValueRow[]>,
  shippingRules: clone(MOCK_SHIPPING_RULES) as MockShippingRule[],
  categoryTree: clone(MOCK_CATEGORY_TREE) as Category[],
  /** پیکربندی ویژگی per دسته */
  productCatalogExtras: {} as Record<
    number,
    import("@/types/admin-product-catalog").AdminProductCatalogExtra
  >,
  categoryCatalog: {
    1: {
      category_id: 1,
      attribute_ids: [1, 2],
      filterable_attribute_ids: [1],
      variant_attribute_ids: [1],
    },
    11: {
      category_id: 11,
      attribute_ids: [1, 2],
      filterable_attribute_ids: [1],
      variant_attribute_ids: [1],
    },
    12: {
      category_id: 12,
      attribute_ids: [2],
      filterable_attribute_ids: [2],
      variant_attribute_ids: [],
    },
    5: {
      category_id: 5,
      attribute_ids: [1, 2],
      filterable_attribute_ids: [1],
      variant_attribute_ids: [1],
    },
  } as Record<
    number,
    {
      category_id: number;
      attribute_ids: number[];
      filterable_attribute_ids: number[];
      variant_attribute_ids: number[];
    }
  >,
};
