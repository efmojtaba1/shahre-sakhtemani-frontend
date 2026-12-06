/**
 * مدل‌های دامنه
 */

import type { PaginationMeta } from "./api";

/** زبان‌های پشتیبانی‌شده */
export type LocaleCode = "fa" | "en" | "ar";

/** نقش‌های سیستم */
export type UserRole = "customer" | "supplier" | "admin";

/** وضعیت سفارش — هم‌ارز با App\Enums\OrderStatus بک‌اند */
export type OrderStatus =
  | "pending"
  | "on_hold"
  | "processing"
  | "shipped"
  | "delivered"
  | "completed"
  | "canceled"
  | "refunded"
  | "failed";

/** وضعیت مرسوله — هم‌ارز با App\Enums\ShipmentStatus بک‌اند */
export type ShipmentStatus =
  | "pending"
  | "preparing"
  | "packed"
  | "shipped"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "failed_delivery"
  | "returned"
  | "lost"
  | "canceled";

/** وضعیت درخواست برداشت */
export type WithdrawalStatus = "pending" | "approved" | "rejected";

/** ترجمه پایه (الگوی product_translations و مشابه) */
export interface TranslationFields {
  locale: LocaleCode;
  name: string;
  slug?: string;
  description?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
}

/** کاربر */
export interface User {
  id: number;
  name: string;
  email: string | null;
  mobile: string | null;
  email_verified_at: string | null;
  mobile_verified_at: string | null;
  avatar: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/** نرخ ارز (exchange_rates) */
export interface ExchangeRate {
  id: number;
  currency_code: string;
  rate: number;
  is_default: boolean;
  updated_at: string;
}

/** تأمین‌کننده / فروشنده */
export interface Supplier {
  id: number;
  user_id: number;
  shop_name: string;
  slug: string;
  is_approved: boolean;
  is_on_vacation: boolean;
  latitude: number | null;
  longitude: number | null;
  delivery_radius_km: number | null;
  created_at: string;
  updated_at: string;
  translations?: TranslationFields[];
}

/** پیکربندی ویژگی‌های دسته (کاتالوگ ادمین) */
export interface CategoryCatalogConfig {
  category_id: number;
  attribute_ids: number[];
  /** زیرمجموعهٔ attribute_ids — برای فیلتر در فروشگاه */
  filterable_attribute_ids: number[];
  /** زیرمجموعهٔ attribute_ids — ویژگی‌های تنوع‌ساز (قیمت‌دار) */
  variant_attribute_ids: number[];
}

/** دسته‌بندی درختی */
export interface Category {
  id: number;
  parent_id: number | null;
  slug: string;
  image: string | null;
  sort_order: number;
  attribute_ids?: number[];
  filterable_attribute_ids?: number[];
  variant_attribute_ids?: number[];
  is_active: boolean;
  children?: Category[];
  translations?: TranslationFields[];
}

/** برند */
export interface Brand {
  id: number;
  slug: string;
  logo: string | null;
  translations?: TranslationFields[];
}

/** تگ */
export interface Tag {
  id: number;
  slug: string;
  translations?: TranslationFields[];
}

/** محصول */
export interface Product {
  id: number;
  supplier_id: number;
  category_id: number;
  brand_id: number | null;
  sku: string;
  price: number;
  compare_at_price: number | null;
  stock: number;
  is_active: boolean;
  flash_sale_ends_at: string | null;
  main_image: string | null;
  translations?: TranslationFields[];
  supplier?: Supplier;
  category?: Category;
  brand?: Brand;
  tags?: Tag[];
}

/** آیتم سبد خرید */
export interface CartItem {
  id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  product?: Product;
}

/** سفارش */
export interface Order {
  id: number;
  user_id: number;
  status: OrderStatus;
  total: number;
  currency_code: string;
  shipping_tracking_code: string | null;
  delivered_at: string | null;
  created_at: string;
  items?: OrderItem[];
}

/** آیتم سفارش */
export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  supplier_id: number;
  quantity: number;
  unit_price: number;
  product?: Product;
}

/** مرسوله تأمین‌کننده */
export interface Shipment {
  id: number;
  order_id: number;
  supplier_id: number;
  status: OrderStatus;
  tracking_code: string | null;
  shipped_at: string | null;
}

/** تیکت پشتیبانی */
export interface Ticket {
  id: number;
  user_id: number;
  subject: string;
  status: "open" | "answered" | "closed";
  priority: "low" | "medium" | "high";
  created_at: string;
  messages?: TicketMessage[];
}

/** پیام تیکت */
export interface TicketMessage {
  id: number;
  ticket_id: number;
  user_id: number;
  body: string;
  attachment: string | null;
  created_at: string;
}

/** تراکنش کیف پول */
export interface WalletTransaction {
  id: number;
  user_id: number;
  amount: number;
  type: "deposit" | "withdraw" | "purchase" | "refund";
  description: string | null;
  created_at: string;
}

/** درخواست برداشت (withdrawals) */
export interface Withdrawal {
  id: number;
  supplier_id: number;
  amount: number;
  status: WithdrawalStatus;
  bank_iban: string;
  created_at: string;
}

/** لاگ حسابرسی */
export interface AuditLog {
  id: number;
  user_id: number | null;
  action: string;
  entity_type: string;
  entity_id: number;
  payload: Record<string, unknown>;
  created_at: string;
}

/** فرم تماس (contact_us) */
export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  created_at: string;
}

/** درخواست همکاری تأمین‌کننده */
export interface SupplierApplication {
  id: number;
  user_id: number | null;
  full_name: string;
  national_id: string;
  mobile: string;
  email: string;
  shop_name: string;
  status: "pending" | "approved" | "rejected";
  documents: string[];
  created_at: string;
}

/** مقاله وبلاگ */
export interface BlogPost {
  id: number;
  slug: string;
  cover_image: string | null;
  published_at: string | null;
  translations?: TranslationFields[];
}

/** انواع بنر — هم‌راستا با App\Enums\BannerType بک‌اند */
export type BannerType = "main_slider" | "sidebar_top" | "middle_promo" | "footer_banner";

/** فیلدهای ترجمه بنر */
export interface BannerTranslationFields {
  title?: string;
  description?: string | null;
  button_text?: string | null;
}

/** بنر */
export interface Banner {
  id: number;
  title: string | null;
  description: string | null;
  button_text: string | null;
  button_link: string | null;
  button_icon: string | null;
  type: BannerType;
  type_label?: string | null;
  priority: number;
  is_active: boolean;
  image_url: string | null;
  translations?: Record<string, BannerTranslationFields>;
}

/** پاسخ ادمین / فروشگاه به نظر */
export interface ProductReviewReply {
  author: string;
  body: string;
  created_at?: string;
  role?: "admin" | "shop" | "support";
}

/** نظر محصول */
export interface ProductReview {
  id: number;
  product_id: number;
  user_id: number;
  rating: number;
  comment: string;
  created_at: string;
  user?: Pick<User, "id" | "name" | "avatar">;
  admin_reply?: ProductReviewReply | null;
}

/** تنظیمات عمومی (شامل exchange_rates) */
export interface SystemSettings {
  default_locale: LocaleCode;
  default_currency: string;
  exchange_rates: ExchangeRate[];
}

/** لیست صفحه‌بندی‌شده با متادیتا */
export interface ListResult<T> {
  items: T[];
  meta: PaginationMeta;
}
