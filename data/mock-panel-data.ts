import type { AdminDashboardData } from "@/types/api";
import type {
  OrderStatus,
  ProductReviewReply,
  ShipmentStatus,
  WithdrawalStatus,
} from "@/types/models";

/** آمار داشبورد تأمین‌کننده */
export const SUPPLIER_DASHBOARD_STATS = {
  total_sales: 45800000,
  orders_count: 156,
  growth_percent: 12.5,
  pending_settlements: 3200000,
};

export const SUPPLIER_SALES_CHART = [
  { month: "فروردین", amount: 3200000 },
  { month: "اردیبهشت", amount: 4100000 },
  { month: "خرداد", amount: 3800000 },
  { month: "تیر", amount: 5200000 },
  { month: "مرداد", amount: 4900000 },
  { month: "شهریور", amount: 6100000 },
];

/** سفارشات نمونه */
export interface MockOrderRow {
  id: number;
  order_number: string;
  status: OrderStatus;
  total: number;
  created_at: string;
  tracking_code?: string;
}

export const MOCK_USER_ORDERS: MockOrderRow[] = [
  {
    id: 101,
    order_number: "GC-1403-101",
    status: "delivered",
    total: 350000,
    created_at: "2025-08-10",
    tracking_code: "TR-8821",
  },
  {
    id: 102,
    order_number: "GC-1403-102",
    status: "shipped",
    total: 520000,
    created_at: "2025-09-02",
    tracking_code: "TR-9012",
  },
  {
    id: 103,
    order_number: "GC-1403-103",
    status: "processing",
    total: 175000,
    created_at: "2025-09-15",
  },
  {
    id: 104,
    order_number: "GC-1403-104",
    status: "pending",
    total: 890000,
    created_at: "2025-10-01",
  },
  {
    id: 105,
    order_number: "GC-1403-105",
    status: "canceled",
    total: 245000,
    created_at: "2025-09-28",
  },
  {
    id: 106,
    order_number: "GC-1403-106",
    status: "shipped",
    total: 1280000,
    created_at: "2025-10-05",
    tracking_code: "POST-7734",
  },
  {
    id: 107,
    order_number: "GC-1403-107",
    status: "delivered",
    total: 465000,
    created_at: "2025-09-20",
    tracking_code: "TR-5540",
  },
  {
    id: 108,
    order_number: "GC-1403-108",
    status: "processing",
    total: 312000,
    created_at: "2025-10-08",
  },
];

type MockUserOrderDetail = {
  order_number: string;
  items: {
    id: number;
    product_id: number;
    name: string;
    quantity: number;
    unit_price: number;
  }[];
  shipping_method?: string;
  shipping_fee?: number;
  recipient_name?: string;
  recipient_mobile?: string;
  shipping_address?: string;
  shipping_province?: string;
  shipping_city?: string;
  delivery_confirmation_code?: string;
};

export const MOCK_USER_ORDER_DETAILS: Record<string, MockUserOrderDetail> = {
  "GC-1403-101": {
    order_number: "GC-1403-101",
    items: [
      { id: 1, product_id: 12, name: "اسپرسو بن مانو ۲۵۰ گرم", quantity: 2, unit_price: 175000 },
    ],
    shipping_method: "post",
    shipping_fee: 45000,
    recipient_name: "علی رضایی",
    recipient_mobile: "09121234567",
    shipping_province: "تهران",
    shipping_city: "تهران",
    shipping_address: "خیابان ولیعصر، کوچه نسترن، پلاک ۱۲",
  },
  "GC-1403-102": {
    order_number: "GC-1403-102",
    items: [
      { id: 1, product_id: 8, name: "قهوه ترک مقدم", quantity: 1, unit_price: 154000 },
      { id: 2, product_id: 15, name: "کپسول قهوه ۱۰ عددی", quantity: 3, unit_price: 122000 },
    ],
    shipping_method: "post",
    shipping_fee: 45000,
    recipient_name: "علی رضایی",
    recipient_mobile: "09121234567",
    shipping_province: "البرز",
    shipping_city: "کرج",
    shipping_address: "میدان آزادگان، برج سپید، واحد ۵",
    delivery_confirmation_code: "482916",
  },
  "GC-1403-103": {
    order_number: "GC-1403-103",
    items: [
      { id: 1, product_id: 3, name: "قهوه ۸۰٪ عربیکا", quantity: 1, unit_price: 175000 },
    ],
    shipping_method: "local",
    shipping_fee: 25000,
    recipient_name: "علی رضایی",
    recipient_mobile: "09121234567",
    shipping_province: "تهران",
    shipping_city: "تهران",
    shipping_address: "سعادت‌آباد، میدان کاج، پلاک ۸۴",
  },
  "GC-1403-104": {
    order_number: "GC-1403-104",
    items: [
      { id: 1, product_id: 21, name: "دم‌افزار فرنچ پرس", quantity: 1, unit_price: 680000 },
      { id: 2, product_id: 12, name: "اسپرسو بن مانو ۲۵۰ گرم", quantity: 1, unit_price: 175000 },
    ],
    shipping_method: "post",
    shipping_fee: 45000,
    recipient_name: "علی رضایی",
    recipient_mobile: "09121234567",
    shipping_province: "اصفهان",
    shipping_city: "اصفهان",
    shipping_address: "خیابان چهارباغ عباسی، پلاک ۲۲",
  },
  "GC-1403-105": {
    order_number: "GC-1403-105",
    items: [
      { id: 1, product_id: 5, name: "قهوه فوری گلد", quantity: 2, unit_price: 100000 },
    ],
    shipping_method: "post",
    shipping_fee: 45000,
    recipient_name: "علی رضایی",
    recipient_mobile: "09121234567",
    shipping_province: "فارس",
    shipping_city: "شیراز",
    shipping_address: "بلوار زند، مجتمع پارس، واحد ۳",
  },
  "GC-1403-106": {
    order_number: "GC-1403-106",
    items: [
      { id: 1, product_id: 30, name: "آسیاب قهوه برقی", quantity: 1, unit_price: 980000 },
      { id: 2, product_id: 12, name: "اسپرسو بن مانو ۲۵۰ گرم", quantity: 2, unit_price: 175000 },
    ],
    shipping_method: "post",
    shipping_fee: 45000,
    recipient_name: "علی رضایی",
    recipient_mobile: "09121234567",
    shipping_province: "خراسان رضوی",
    shipping_city: "مشهد",
    shipping_address: "بلوار سجاد، بین سجاد ۳۳ و ۳۵",
    delivery_confirmation_code: "719305",
  },
  "GC-1403-107": {
    order_number: "GC-1403-107",
    items: [
      { id: 1, product_id: 18, name: "پودر هات چاکلت", quantity: 3, unit_price: 155000 },
    ],
    shipping_method: "local",
    shipping_fee: 25000,
    recipient_name: "علی رضایی",
    recipient_mobile: "09121234567",
    shipping_province: "تهران",
    shipping_city: "تهران",
    shipping_address: "جنت‌آباد مرکزی، خیابان ۱۴ غربی",
  },
  "GC-1403-108": {
    order_number: "GC-1403-108",
    items: [
      { id: 1, product_id: 9, name: "قهوه رستری اختصاصی", quantity: 2, unit_price: 156000 },
    ],
    shipping_method: "post",
    shipping_fee: 45000,
    recipient_name: "علی رضایی",
    recipient_mobile: "09121234567",
    shipping_province: "گیلان",
    shipping_city: "رشت",
    shipping_address: "گلسار، خیابان ۱۱۷، پلاک ۹",
  },
};

/** محصول تأمین‌کننده */
export interface MockSupplierProduct {
  id: number;
  name: string;
  sku: string;
  price: number;
  stock: number;
  status: "active" | "pending" | "rejected";
}

export const MOCK_SUPPLIER_PRODUCTS: MockSupplierProduct[] = [
  {
    id: 1,
    name: "اسپرسو بن مانو",
    sku: "BM-ESP-250",
    price: 175000,
    stock: 42,
    status: "active",
  },
  {
    id: 2,
    name: "قهوه ترک مقدم",
    sku: "TR-02",
    price: 154000,
    stock: 28,
    status: "pending",
  },
];

export const MOCK_SUPPLIER_ORDERS: MockOrderRow[] = [
  {
    id: 201,
    order_number: "GC-S-201",
    status: "processing",
    total: 175000,
    created_at: "2025-09-14",
  },
  {
    id: 202,
    order_number: "GC-S-202",
    status: "shipped",
    total: 420000,
    created_at: "2025-09-12",
    tracking_code: "POST-4421",
  },
];

/** تسویه‌حساب */
export interface MockSettlement {
  id: number;
  amount: number;
  status: "pending" | "paid" | "rejected";
  created_at: string;
  iban: string;
}

export const MOCK_SETTLEMENTS: MockSettlement[] = [
  {
    id: 1,
    amount: 2500000,
    status: "paid",
    created_at: "2025-08-01",
    iban: "IR120000000000000000000001",
  },
  {
    id: 2,
    amount: 1800000,
    status: "pending",
    created_at: "2025-09-10",
    iban: "IR120000000000000000000002",
  },
];

/** تیکت */
export interface MockTicket {
  id: number;
  subject: string;
  user_name: string;
  status: "open" | "pending" | "answered" | "customer_replied" | "closed" | "on_hold";
  priority: "low" | "medium" | "high";
  updated_at: string;
}

/** تیکت‌های پنل تأمین‌کننده */
export const MOCK_SUPPLIER_TICKETS: MockTicket[] = [
  {
    id: 101,
    subject: "سؤال درباره کمیسیون تسویه",
    user_name: "محمد رضایی",
    status: "answered",
    priority: "low",
    updated_at: "2025-09-08",
  },
  {
    id: 102,
    subject: "خطا در آپلود تصویر محصول",
    user_name: "رضا کریمی",
    status: "open",
    priority: "high",
    updated_at: "2025-09-14",
  },
];

/** پیام تیکت نمونه */
export interface MockTicketMessage {
  id: number;
  ticket_id: number;
  body: string;
  is_staff: boolean;
  created_at: string;
}

export const MOCK_TICKET_MESSAGES: Record<number, MockTicketMessage[]> = {
  1: [
    {
      id: 1,
      ticket_id: 1,
      body: "سفارش من هنوز ارسال نشده. لطفاً پیگیری کنید.",
      is_staff: false,
      created_at: "2025-09-09T10:00:00Z",
    },
    {
      id: 2,
      ticket_id: 1,
      body: "سلام و وقت بخیر. سفارش شما در صف ارسال است و تا پایان امروز تحویل پست می‌شود.",
      is_staff: true,
      created_at: "2025-09-09T16:30:00Z",
    },
    {
      id: 5,
      ticket_id: 1,
      body: "ممنون. اگر امکانش هست کد رهگیری را هم ارسال کنید.",
      is_staff: false,
      created_at: "2025-09-10T09:15:00Z",
    },
    {
      id: 6,
      ticket_id: 1,
      body: "سفارش شما امروز ارسال شد. کد رهگیری: TR-8821\nمی‌توانید وضعیت مرسوله را از بخش سفارشات پیگیری کنید.",
      is_staff: true,
      created_at: "2025-09-10T14:00:00Z",
    },
    {
      id: 7,
      ticket_id: 1,
      body: "عالی، ممنون از پیگیری سریع.",
      is_staff: false,
      created_at: "2025-09-10T18:45:00Z",
    },
  ],
  2: [
    {
      id: 3,
      ticket_id: 2,
      body: "پرداخت از کیف پول خطا می‌دهد.",
      is_staff: false,
      created_at: "2025-09-14T09:00:00Z",
    },
    {
      id: 4,
      ticket_id: 2,
      body: "سلام. مشکل موقتی درگاه برطرف شد. لطفاً صفحه را یک‌بار رفرش کنید و دوباره پرداخت را انجام دهید. در صورت تکرار خطا، شماره سفارش را برای ما ارسال کنید.",
      is_staff: true,
      created_at: "2025-09-14T11:30:00Z",
    },
  ],
};

export const MOCK_TICKETS: MockTicket[] = [
  {
    id: 1,
    subject: "تأخیر در ارسال سفارش",
    user_name: "علی محمدی",
    status: "answered",
    priority: "medium",
    updated_at: "2025-09-10",
  },
  {
    id: 2,
    subject: "مشکل در پرداخت کیف پول",
    user_name: "سارا احمدی",
    status: "answered",
    priority: "high",
    updated_at: "2025-09-14",
  },
];

/** تراکنش کیف پول */
export interface MockWalletTx {
  id: number;
  amount: number;
  type: "deposit" | "withdraw" | "purchase" | "refund";
  description: string;
  created_at: string;
}

export const MOCK_WALLET = {
  balance: 1250000,
  transactions: [
    {
      id: 1,
      amount: 500000,
      type: "deposit" as const,
      description: "شارژ از درگاه",
      created_at: "2025-09-01",
    },
    {
      id: 2,
      amount: -175000,
      type: "purchase" as const,
      description: "خرید محصول",
      created_at: "2025-09-05",
    },
    {
      id: 3,
      amount: 925000,
      type: "deposit" as const,
      description: "شارژ کیف پول",
      created_at: "2025-09-12",
    },
  ] satisfies MockWalletTx[],
};

/** ادمین */
export const ADMIN_DASHBOARD_STATS: AdminDashboardData = {
  users: 1240,
  products_total: 356,
  orders_today: 42,
  withdrawals_pending: 5,
};

import type { AdminUserAccountStatus } from "@/lib/admin-user-status";

export interface MockAdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
  role_label?: string;
  account_status: AdminUserAccountStatus;
  /** بک‌اند این فیلد را نمی‌فرستد — از status عددی ساخته می‌شود */
  is_active?: boolean;
  mobile?: string;
  /** شماره تماس اضطراری — اختیاری */
  secondary_phone?: string;
  national_code?: string;
  created_at?: string;
  province?: string;
  province_id?: number | null;
  city?: string;
  city_id?: number | null;
  street_address?: string;
  postal_code?: string;
  shop_name?: string;
  wallet?: { balance?: number | null } | null;
}

export const MOCK_ADMIN_USERS: MockAdminUser[] = [
  {
    id: 1,
    name: "علی رضایی",
    email: "ali@test.com",
    role: "customer",
    account_status: "active",
    is_active: true,
    mobile: "09121234567",
    created_at: "2024-03-15",
    province: "تهران",
    city: "تهران",
    street_address: "خیابان ولیعصر، پلاک ۱۲",
    postal_code: "1234567890",
  },
  {
    id: 2,
    name: "مریم احمدی",
    email: "maryam@test.com",
    role: "supplier",
    account_status: "active",
    is_active: true,
    mobile: "09351234567",
    created_at: "2024-05-02",
    province: "اصفهان",
    city: "اصفهان",
    street_address: "خیابان چهارباغ، پلاک ۸",
    postal_code: "8173654321",
    shop_name: "قهوه‌خانه مریم",
  },
  {
    id: 3,
    name: "مدیر سیستم",
    email: "efmojtaba1@gmail.com",
    role: "admin",
    account_status: "active",
    is_active: true,
    mobile: "09121112222",
    created_at: "2024-01-10",
    province: "تهران",
    city: "تهران",
    street_address: "دفتر مرکزی",
    postal_code: "1234567890",
    shop_name: "گلدن کافی",
  },
];

export interface MockSupplierApplication {
  id: number;
  user_id?: number;
  tracking_code?: string;
  full_name: string;
  national_id?: string;
  economic_code?: string;
  shop_name: string;
  /** فروشگاه خودی پلتفرم — تب تامین‌کننده برای آن تنظیمات کلی را نشان می‌دهد */
  is_platform_store?: boolean;
  status: "pending" | "approved" | "rejected";
  /** وضعیت حساب پس از تأیید — فقط برای status === approved */
  account_active?: boolean;
  created_at: string;
  mobile?: string;
  /** شماره تماس اضطراری — از کاربر پشت رکورد همکار */
  secondary_phone?: string;
  email?: string;
  province?: string;
  city?: string;
  postal_code?: string;
  street_address?: string;
  address?: string;
  /** زمینه همکاری — برچسب نقش انتخاب‌شده */
  cooperation_role?: string;
  /** شناسه نقش زمینه همکاری (برای پیش‌پر کردن فرم ویرایش) */
  cooperation_role_id?: number;
  /** شناسه استان/شهر انبار (برای پیش‌پر کردن فرم ویرایش) */
  province_id?: number;
  city_id?: number;
  /** اطلاعات بانکی (از رکورد همکار/طرف حساب) */
  bank_details?: {
    bank_name?: string | null;
    bank_account_name?: string | null;
    card_number?: string | null;
    iban?: string | null;
    is_complete?: boolean;
  };
  documents?: { label: string; url: string }[];
}

export interface SupplierSettings {
  shop_name: string;
  is_on_vacation: boolean;
  delivery_radius_km: number;
  latitude: number | null;
  longitude: number | null;
}

export const MOCK_SUPPLIER_SETTINGS: SupplierSettings = {
  shop_name: "رستری گلدن کافی",
  is_on_vacation: false,
  delivery_radius_km: 15,
  latitude: 35.7219,
  longitude: 51.3347,
};

export const MOCK_SUPPLIER_APPLICATIONS: MockSupplierApplication[] = [
  {
    id: 1,
    full_name: "حسین کریمی",
    national_id: "0012345678",
    shop_name: "رستری نوین",
    status: "pending",
    created_at: "2025-09-13",
    mobile: "09121234567",
    email: "hossein@example.com",
    province: "تهران",
    city: "تهران",
    postal_code: "1234567890",
    street_address: "میرداماد، خیابان البرز، پلاک ۱۲",
    address: "میرداماد، خیابان البرز، پلاک ۱۲",
    cooperation_role: "تأمین‌کننده",
    documents: [
      { label: "کارت ملی", url: "/images/products/p1.png" },
      { label: "مجوز کسب‌وکار", url: "/images/products/p2.png" },
    ],
  },
  {
    id: 2,
    full_name: "زهرا موسوی",
    national_id: "0023456789",
    shop_name: "قهوه لمی",
    status: "pending",
    created_at: "2025-09-14",
    mobile: "09351234567",
    email: "zahra@example.com",
    province: "اصفهان",
    city: "اصفهان",
    postal_code: "8173654321",
    street_address: "خیابان چهارباغ، کوچه ۵",
    address: "خیابان چهارباغ، کوچه ۵",
    cooperation_role: "نماینده فروش",
    documents: [
      { label: "کارت ملی", url: "/images/products/p3.png" },
      { label: "مجوز کسب‌وکار", url: "/images/products/p4.png" },
    ],
  },
  {
    id: 3,
    full_name: "علی محمدی",
    national_id: "0034567890",
    shop_name: "رستری گلدن کافی",
    status: "approved",
    account_active: true,
    created_at: "2025-08-01",
    mobile: "09121112233",
    email: "golden@example.com",
    province: "تهران",
    city: "تهران",
    postal_code: "1998765432",
    street_address: "ولیعصر، پلاک ۴۵",
    address: "ولیعصر، پلاک ۴۵",
    cooperation_role: "تأمین‌کننده",
    documents: [
      { label: "کارت ملی", url: "/images/products/p1.png" },
      { label: "مجوز کسب‌وکار", url: "/images/products/p2.png" },
    ],
  },
  {
    id: 4,
    full_name: "سارا نوری",
    national_id: "0045678901",
    shop_name: "کافه آرت",
    status: "rejected",
    created_at: "2025-09-10",
    mobile: "09123334455",
    email: "sara.nouri@example.com",
    province: "شیراز",
    city: "شیراز",
    postal_code: "7134567890",
    street_address: "بلوار زند، پلاک ۲۲",
    address: "بلوار زند، پلاک ۲۲",
    cooperation_role: "تأمین‌کننده",
    documents: [
      { label: "کارت ملی", url: "/images/products/p5.png" },
      { label: "مجوز کسب‌وکار", url: "/images/products/p6.png" },
    ],
  },
  {
    id: 5,
    full_name: "رضا احمدی",
    national_id: "0056789012",
    shop_name: "دانه سبز",
    status: "rejected",
    created_at: "2025-09-08",
    mobile: "09367778899",
    email: "reza.ahmadi@example.com",
    province: "مشهد",
    city: "مشهد",
    postal_code: "9187654321",
    street_address: "احمدآباد، خیابان ۱۷",
    address: "احمدآباد، خیابان ۱۷",
    cooperation_role: "تأمین‌کننده",
    documents: [
      { label: "کارت ملی", url: "/images/products/p2.png" },
      { label: "مجوز کسب‌وکار", url: "/images/products/p3.png" },
    ],
  },
  {
    id: 6,
    full_name: "مینا صادقی",
    national_id: "0067890123",
    shop_name: "رستری لمی",
    status: "pending",
    created_at: "2025-09-15",
    mobile: "09125556677",
    email: "mina.sadghi@example.com",
    province: "تبریز",
    city: "تبریز",
    postal_code: "5167890123",
    street_address: "ولیعصر، مجتمع تجاری نور",
    address: "ولیعصر، مجتمع تجاری نور",
    cooperation_role: "توزیع‌کننده",
    documents: [
      { label: "کارت ملی", url: "/images/products/p4.png" },
      { label: "مجوز کسب‌وکار", url: "/images/products/p5.png" },
    ],
  },
  {
    id: 7,
    full_name: "امیر حسینی",
    national_id: "0078901234",
    shop_name: "قهوه خانه سنتی",
    status: "pending",
    created_at: "2025-09-16",
    mobile: "09358889900",
    email: "amir.hosseini@example.com",
    province: "کرج",
    city: "کرج",
    postal_code: "3145678901",
    street_address: "گوهردشت، فاز ۳، پلاک ۱۸",
    address: "گوهردشت، فاز ۳، پلاک ۱۸",
    cooperation_role: "تأمین‌کننده",
    documents: [
      { label: "کارت ملی", url: "/images/products/p6.png" },
      { label: "مجوز کسب‌وکار", url: "/images/products/p1.png" },
    ],
  },
  {
    id: 8,
    full_name: "نیما رضایی",
    national_id: "0089012345",
    shop_name: "کافه روستا",
    status: "approved",
    account_active: true,
    created_at: "2025-08-20",
    mobile: "09126667788",
    email: "nima.rezaei@example.com",
    province: "تهران",
    city: "تهران",
    postal_code: "1456789012",
    street_address: "سعادت‌آباد، میدان کاج",
    address: "سعادت‌آباد، میدان کاج",
    cooperation_role: "توزیع‌کننده",
    documents: [
      { label: "کارت ملی", url: "/images/products/p3.png" },
      { label: "مجوز کسب‌وکار", url: "/images/products/p4.png" },
    ],
  },
  {
    id: 9,
    full_name: "لیلا کاظمی",
    national_id: "0090123456",
    shop_name: "دانه طلایی",
    status: "approved",
    account_active: false,
    created_at: "2025-07-15",
    mobile: "09359990011",
    email: "leila.kazemi@example.com",
    province: "اصفهان",
    city: "کاشان",
    postal_code: "8712345678",
    street_address: "خیابان فاضل نراقی",
    address: "خیابان فاضل نراقی",
    cooperation_role: "نماینده فروش",
    documents: [
      { label: "کارت ملی", url: "/images/products/p5.png" },
      { label: "مجوز کسب‌وکار", url: "/images/products/p6.png" },
    ],
  },
];

export interface MockWithdrawal {
  id: number;
  /** شناسهٔ کاربر درخواست‌دهنده — برای رفتن به فرم مشاهده کاربر */
  user_id?: number | null;
  supplier_name: string;
  phone?: string | null;
  account?: string | null;
  amount: number;
  status: WithdrawalStatus | "pending";
  reference_number?: string | null;
  admin_message?: string | null;
  created_at: string;
  paid_at?: string | null;
}

export interface MockBrand {
  id: number;
  name: string;
  slug: string;
  is_active: boolean;
}

export const MOCK_BRANDS: MockBrand[] = [
  { id: 1, name: "بن مانو", slug: "bonmano", is_active: true },
  { id: 2, name: "اسپرسو لند", slug: "espresso-land", is_active: true },
  { id: 3, name: "کافه‌میکس", slug: "cafemix", is_active: false },
];

export interface MockTag {
  id: number;
  name: string;
  slug: string;
}

export const MOCK_TAGS: MockTag[] = [
  { id: 1, name: "اسپرسو", slug: "espresso" },
  { id: 2, name: "دمی", slug: "pour-over" },
  { id: 3, name: "ارگانیک", slug: "organic" },
];

export interface MockBanner {
  id: number;
  title: string;
  position: string;
  is_active: boolean;
}

export const MOCK_BANNERS: MockBanner[] = [
  { id: 1, title: "اسلایدر اصلی — تخفیف پاییز", position: "home_hero", is_active: true },
  { id: 2, title: "بنر دسته قهوه", position: "category_sidebar", is_active: true },
];

export interface MockBlogPost {
  id: number;
  title: string;
  slug: string;
  status: "draft" | "published";
  published_at: string;
}

export const MOCK_BLOG_POSTS: MockBlogPost[] = [
  {
    id: 1,
    title: "راهنمای انتخاب آسیاب قهوه",
    slug: "grinder-guide",
    status: "published",
    published_at: "2025-08-20",
  },
  {
    id: 2,
    title: "تفاوت رست لایت و مدیوم",
    slug: "roast-levels",
    status: "draft",
    published_at: "—",
  },
];

export type FlashSaleDiscountType = "percent" | "fixed";

export interface MockFlashSale {
  id: number;
  product_name: string;
  /** نوع تخفیف: درصدی یا مبلغی */
  discount_type?: FlashSaleDiscountType;
  /** درصد تخفیف (وقتی نوع = percent) */
  discount_percent: number;
  /** مبلغ تخفیف به تومان (وقتی نوع = fixed) */
  discount_amount?: number;
  sale_quantity: number;
  sold_quantity: number;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
}

export const MOCK_FLASH_SALES: MockFlashSale[] = [
  {
    id: 1,
    product_name: "قهوه اسپرسو بن مانو مدل پریسکا",
    discount_percent: 17,
    sale_quantity: 50,
    sold_quantity: 0,
    starts_at: "2025-01-01",
    ends_at: "2027-12-31",
    is_active: true,
  },
];

export type DiscountCodeTypeDto = "percent" | "fixed";

export interface MockDiscountCode {
  id: number;
  code: string;
  type: DiscountCodeTypeDto;
  value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  usage_count: number;
}

export const MOCK_DISCOUNT_CODES: MockDiscountCode[] = [
  {
    id: 1,
    code: "WELCOME10",
    type: "percent",
    value: 10,
    min_order_amount: 200000,
    max_discount_amount: 50000,
    starts_at: "2025-01-01",
    ends_at: "2026-12-31",
    is_active: true,
    usage_count: 0,
  },
];

export interface MockAttribute {
  id: number;
  name: string;
  slug: string;
  values_count: number;
  /** تأثیر بر قیمت نهایی محصول */
  affects_price: boolean;
  /** نمایش در فیلتر فروشگاه */
  is_filterable: boolean;
}

export const MOCK_ATTRIBUTES: MockAttribute[] = [
  {
    id: 1,
    name: "وزن",
    slug: "weight",
    values_count: 3,
    affects_price: true,
    is_filterable: true,
  },
  {
    id: 2,
    name: "درجه رست",
    slug: "roast",
    values_count: 4,
    affects_price: false,
    is_filterable: true,
  },
];

export interface MockAttributeValueRow {
  id: number;
  attribute_id: number;
  value: string;
  label: string;
  /** مازاد قیمت (تومان) وقتی affects_price فعال است */
  price_delta: number;
  sort_order: number;
}

export interface MockPackagingType {
  id: number;
  name: string;
  is_active: boolean;
  sort_order: number;
}


export interface CatalogReadiness {
  brands: number;
  tags: number;
  categories: number;
  attributes: number;
  attribute_values: number;
  shipping_tariffs: number;
  ready: boolean;
}

export interface MockReview {
  id: number;
  product_id?: number | null;
  product_name: string;
  user_name: string;
  rating: number;
  comment?: string | null;
  status: "pending" | "approved" | "rejected";
  created_at?: string;
  admin_reply?: ProductReviewReply | null;
}

export const MOCK_REVIEWS: MockReview[] = [
  {
    id: 1,
    product_id: 1,
    product_name: "قهوه اسپرسو بن مانو",
    user_name: "سارا",
    rating: 5,
    comment: "عطر و طعم عالی بود.",
    status: "pending",
    created_at: "2026-05-10",
  },
  {
    id: 2,
    product_id: 2,
    product_name: "قهوه ترک مقدم",
    user_name: "رضا",
    rating: 4,
    comment: "کیفیت خوب، ارسال سریع.",
    status: "approved",
    created_at: "2026-05-08",
    admin_reply: null,
  },
  {
    id: 3,
    product_id: 1,
    product_name: "قهوه اسپرسو بن مانو",
    user_name: "رضا",
    rating: 3,
    comment: "بسته‌بندی می‌توانست بهتر باشد.",
    status: "pending",
    created_at: "2026-05-12",
  },
  {
    id: 4,
    product_id: 3,
    product_name: "کاپوچینو کلاسیک",
    user_name: "سارا",
    rating: 5,
    comment: "دوباره سفارش می‌دهم.",
    status: "rejected",
    created_at: "2026-04-20",
  },
];

export interface MockAdminOrder {
  id: number;
  order_number: string;
  barcode?: string;
  channel?: "online" | "pickup";
  customer: string;
  total: number;
  status: string;
  created_at: string;
  /** کاربر ثبت‌کننده — برای مودال اطلاعات کاربر در فاکتورهای صادر شده */
  user?: {
    id: number;
    first_name: string;
    last_name: string;
    phone: string | null;
    national_code: string | null;
  } | null;
}

export const MOCK_ADMIN_ORDERS: MockAdminOrder[] = [
  {
    id: 1,
    order_number: "GC-1403-501",
    barcode: "6290100010017",
    customer: "علی رضایی",
    total: 350000,
    status: "processing",
    created_at: "2025-09-15",
  },
  {
    id: 2,
    order_number: "GC-1403-502",
    barcode: "6290100010024",
    customer: "مریم احمدی",
    total: 520000,
    status: "shipped",
    created_at: "2025-09-14",
  },
  {
    id: 3,
    order_number: "GC-1403-503",
    barcode: "6290100010031",
    customer: "حسین کریمی",
    total: 1280000,
    status: "processing",
    created_at: "2025-09-16",
  },
];

export interface MockLocation {
  id: number;
  name: string;
  type: "country" | "province" | "city";
  parent?: string;
}

export const MOCK_LOCATIONS: MockLocation[] = [
  { id: 1, name: "ایران", type: "country" },
  { id: 2, name: "تهران", type: "province", parent: "ایران" },
  { id: 3, name: "تهران", type: "city", parent: "تهران" },
];

export interface MockPermission {
  id: number;
  name: string;
  /** برچسب فارسی برای پنل */
  label: string;
  /** توضیح/گروه دسترسی */
  description?: string;
}

export const MOCK_PERMISSIONS: MockPermission[] = [
  { id: 1, name: "products.view", label: "مشاهده محصولات" },
  { id: 2, name: "products.edit", label: "ویرایش محصولات" },
  { id: 3, name: "products.create", label: "ایجاد محصول" },
  { id: 4, name: "orders.view", label: "مشاهده سفارشات" },
  { id: 5, name: "orders.manage", label: "مدیریت سفارشات" },
  { id: 6, name: "users.view", label: "مشاهده کاربران" },
  { id: 7, name: "users.manage", label: "مدیریت کاربران" },
  { id: 8, name: "suppliers.approve", label: "تأیید تأمین‌کننده" },
  { id: 9, name: "withdrawals.approve", label: "تأیید برداشت" },
  { id: 10, name: "content.posts", label: "مدیریت مقالات" },
  { id: 11, name: "content.banners", label: "مدیریت بنرها" },
  { id: 12, name: "settings.edit", label: "تنظیمات سایت" },
  { id: 13, name: "tickets.manage", label: "پشتیبانی و تیکت" },
  { id: 14, name: "roles.manage", label: "مدیریت نقش‌ها" },
];

const ALL_PERMISSION_IDS = MOCK_PERMISSIONS.map((p) => p.id);

export interface MockRole {
  id: number;
  name: string;
  label: string;
  permissionIds?: number[];
  /** دسترسی‌های نقش — API یک آرایه از آبجکت‌های Permission می‌فرستد */
  permissions?: MockPermission[] | number;
  isSystem?: boolean;
}

export const MOCK_ROLES: MockRole[] = [
  {
    id: 1,
    name: "admin",
    label: "مدیر سیستم",
    permissionIds: [...ALL_PERMISSION_IDS],
    isSystem: true,
  },
  {
    id: 2,
    name: "supplier",
    label: "تأمین‌کننده",
    permissionIds: [1, 2, 3, 4, 5],
    isSystem: true,
  },
  {
    id: 3,
    name: "customer",
    label: "مشتری",
    permissionIds: [1, 4],
    isSystem: true,
  },
  {
    id: 4,
    name: "writer",
    label: "نویسنده",
    permissionIds: [10, 11, 1],
    isSystem: false,
  },
  {
    id: 5,
    name: "accountant",
    label: "حسابدار",
    permissionIds: [4, 5, 9],
    isSystem: false,
  },
];

export interface MockShipment {
  id: number;
  order_number: string;
  supplier_id: number;
  tracking: string;
  status: ShipmentStatus;
  supplier: string;
  customer: string;
  province: string;
  city: string;
  barcode?: string;
  /** ISO میلادی — برای فیلتر بازهٔ تاریخ (پاسخ بکاند/Mock Para) */
  created_at?: string;
}

export const MOCK_SHIPMENTS: MockShipment[] = [
  {
    id: 2,
    order_number: "GC-1403-502",
    supplier_id: 3,
    tracking: "TR-9012",
    status: "shipped",
    supplier: "رستری گلدن کافی",
    customer: "مریم احمدی",
    province: "تهران",
    city: "تهران",
    barcode: "6290100010024",
    created_at: "2025-09-28",
  },
  {
    id: 3,
    order_number: "GC-10001",
    supplier_id: 3,
    tracking: "POST-9912",
    status: "delivered",
    supplier: "رستری گلدن کافی",
    customer: "حسین کریمی",
    province: "اصفهان",
    city: "اصفهان",
    barcode: "6290100010031",
    created_at: "2025-10-01",
  },
];

export interface MockAuditLog {
  id: number;
  action: string;
  user: string;
  entity: string;
  created_at: string;
}

export const MOCK_AUDIT_LOGS: MockAuditLog[] = [
  {
    id: 1,
    action: "withdrawal.approved",
    user: "efmojtaba1@gmail.com",
    entity: "Withdrawal #1",
    created_at: "2025-09-14T10:00:00",
  },
  {
    id: 2,
    action: "supplier.approved",
    user: "efmojtaba1@gmail.com",
    entity: "SupplierApplication #1",
    created_at: "2025-09-13T15:30:00",
  },
];

export const MOCK_WITHDRAWALS: MockWithdrawal[] = [
  {
    id: 1,
    supplier_name: "رستری گلدن",
    amount: 3200000,
    status: "pending",
    created_at: "2025-09-12",
  },
  {
    id: 2,
    supplier_name: "قهوه آریا",
    amount: 1500000,
    status: "pending",
    created_at: "2025-09-14",
  },
];
