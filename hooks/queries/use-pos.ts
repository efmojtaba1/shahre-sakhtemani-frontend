"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import { ADMIN_WRITE_TIMEOUT_MS } from "@/lib/query/fetcher";
import type {
  PosSearchProduct,
  PosOrder,
  PosOrderRevision,
  PosCreateSalePayload,
  PosPaymentMethod,
} from "@/types/pos";
import { isValidIranMobile } from "@/lib/auth/validation";
import { normalizeAmountDigits } from "@/lib/i18n/format";

function invalidatePosCustomerWallet(
  queryClient: ReturnType<typeof useQueryClient>,
  customerId: number | null
) {
  if (customerId === null) return;
  queryClient.invalidateQueries({
    queryKey: queryKeys.admin.user(customerId),
  });
  queryClient.invalidateQueries({ queryKey: queryKeys.admin.users() });
}

export interface PosCustomerSearchResult {
  id: number;
  name: string;
  mobile: string;
  email: string;
  national_code: string;
}

interface PaginatedPosOrders {
  data: PosOrder[];
  meta?: { current_page: number; last_page: number; total: number };
}

export async function fetchPosProducts(
  q: string,
  signal?: AbortSignal
): Promise<PosSearchProduct[]> {
  if (!q.trim()) return [];
  const res = await queryFetch<{ data: PosSearchProduct[] }>(
    `/backend/admin/pos/products?q=${encodeURIComponent(q.trim())}`,
    { signal }
  );
  return res.data ?? [];
}

/** جستجوی محصولات برای صندوق فروش (بارکد / SKU / نام) */
export function usePosProductSearch(q: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.posProducts(q),
    queryFn: ({ signal }) => fetchPosProducts(q, signal),
    enabled: enabled && q.trim().length > 0,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: false,
    placeholderData: (previousData) => previousData,
  });
}

/** جزئیات یک محصول با شناسه — مودال اطلاعات محصول (تصویر، تنوع‌ها، آمار فروش) */
export async function fetchPosProduct(
  id: number,
  signal?: AbortSignal
): Promise<PosSearchProduct | null> {
  const res = await queryFetch<{ data: PosSearchProduct | null }>(
    `/backend/admin/pos/products/${id}`,
    // اولین باز شدن مودال ممکن است آمار را برای اولین بار بسازد — سقف بالاتر
    { signal, timeoutMs: 20_000 }
  );
  return res.data ?? null;
}

async function fetchPosCustomers(query: string): Promise<PosCustomerSearchResult[]> {
  // endpoint سبک POS: یک کوئری روی ستون‌های لازم.
  // /admin/users مسیر صفحهٔ کاربران است (شمارش کل + کیف پول + مدیا + نقش‌ها
  // + استعلام امانی ≈ ۶ کوئری) و با ~۳۲۰ms به‌ازای هر کوئری، سرچ را کند می‌کرد.
  const params = new URLSearchParams({ per_page: "8" });
  if (query.trim()) params.set("q", query.trim());
  const response = await queryFetch<{
    data?: Array<{
      id: number;
      name?: string;
      mobile?: string;
      email?: string;
      national_code?: string;
    }>;
  }>(`/backend/admin/pos/customers?${params}`);
  return (response.data ?? [])
    .map((user) => ({
      id: Number(user.id),
      name: String(user.name ?? "").trim(),
      mobile: String(user.mobile ?? ""),
      email: String(user.email ?? ""),
      national_code: String(user.national_code ?? ""),
    }))
    .filter((user) => Number.isFinite(user.id) && user.name.length > 0);
}

/** جستجوی زنده کاربران برای انتخاب مشتری در صندوق فروش */
export function usePosCustomerSearch(query: string, enabled = true) {
  const normalizedQuery = query.trim();
  return useQuery({
    queryKey: queryKeys.admin.posCustomers(normalizedQuery),
    queryFn: () => fetchPosCustomers(normalizedQuery),
    enabled,
    staleTime: 2 * 1000,
    gcTime: 2 * 60 * 1000,
    retry: false,
    placeholderData: (previousData) => previousData,
  });
}

/** یکسان‌سازی قالب شمارهٔ موبایل برای مقایسه: ۰۰۹۸…/۹۸…/۹… بدون صفر → ۰۹۱۷… */
function normalizeMobileDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("0098")) digits = digits.slice(4);
  else if (digits.startsWith("98")) digits = digits.slice(2);
  if (digits.length === 10 && digits.startsWith("9")) digits = `0${digits}`;
  return digits;
}

/**
 * یافتن مشتری ثبت‌شدهٔ سایت با شمارهٔ موبایل کامل (مثل ۰۹۱۷…).
 * برای پر کردن خودکار فرم مشتری گذری صندوق فروش استفاده می‌شود؛
 * اگر شماره قالب موبایل کامل نداشته باشد یا کاربری پیدا نشود null برمی‌گردد.
 */
export async function findPosCustomerByPhone(
  phone: string
): Promise<PosCustomerSearchResult | null> {
  const normalized = normalizeMobileDigits(phone);
  if (!isValidIranMobile(normalized)) return null;
  const results = await fetchPosCustomers(phone);
  return (
    results.find((c) => normalizeMobileDigits(c.mobile) === normalized) ?? null
  );
}

/**
 * یافتن مشتری ثبت‌شدهٔ سایت با کد ملی ۱۰ رقمی.
 * همان endpoint سبک POS (جستجو روی کد ملی هم انجام می‌شود)؛ برای پر کردن
 * خودکار اطلاعات مشتری در صندوق فروش.
 */
export async function findPosCustomerByNationalCode(
  nationalCode: string
): Promise<PosCustomerSearchResult | null> {
  const normalized = normalizeAmountDigits(nationalCode).replace(/\D/g, "");
  if (normalized.length !== 10) return null;
  const results = await fetchPosCustomers(normalized);
  return (
    results.find(
      (c) => normalizeAmountDigits(c.national_code).replace(/\D/g, "") === normalized
    ) ?? null
  );
}

async function fetchPosOrders(
  params?: Record<string, unknown>
): Promise<PaginatedPosOrders> {
  const qs = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
    });
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return queryFetch<PaginatedPosOrders>(`/backend/admin/pos/orders${suffix}`);
}

/** لیست فاکتورهای حضوری */
export function usePosOrders(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: queryKeys.admin.posOrders(params),
    queryFn: () => fetchPosOrders(params),
    staleTime: 20 * 1000,
  });
}

/** ردیف پیش‌فاکتور برای لیست «فاکتورهای امروز» — هم‌شکل PosOrder تا در همان مودال رندر شود */
export interface PosProformaRow {
  kind: "proforma";
  id: number;
  order_number: string;
  buyer_name: string | null;
  final_amount: number;
  created_at: string;
  created_at_jalali: string | null;
}

interface PaginatedProformas {
  data: Array<{
    id: number;
    proforma_number: string;
    buyer_name: string | null;
    final_amount: number;
    created_at: string;
    created_at_jalali?: string | null;
  }>;
}

/** پیش‌فاکتورهای یک بازهٔ تاریخ — برای نمایش در فاکتورهای امروز POS */
export function usePosProformas(fromDate?: string, toDate?: string) {
  return useQuery({
    queryKey: ["admin", "pos", "proformas", fromDate ?? "", toDate ?? ""],
    queryFn: async (): Promise<PosProformaRow[]> => {
      const qs = new URLSearchParams();
      if (fromDate) qs.set("from_date", fromDate);
      if (toDate) qs.set("to_date", toDate);
      qs.set("per_page", "100");
      const res = await queryFetch<PaginatedProformas>(
        `/backend/admin/proformas?${qs.toString()}`
      );
      return (res.data ?? []).map((p) => ({
        kind: "proforma" as const,
        id: p.id,
        order_number: p.proforma_number,
        buyer_name: p.buyer_name,
        final_amount: p.final_amount,
        created_at: p.created_at,
        created_at_jalali: p.created_at_jalali ?? null,
      }));
    },
    staleTime: 20 * 1000,
  });
}

/**
 * نرخ مالیات فروش حضوری — بک‌اند (PosOrderService) روی final_amount،
 * نرخ مالیات از تنظیمات را اعمال می‌کند؛ فرانت باید همان را در
 * «قابل پرداخت» بشمارد وگرنه مشتری با پرداخت دقیق، نسیه ثبت می‌شود.
 */
const DEFAULT_POS_TAX_RATE = 10;

async function fetchPosTaxRate(): Promise<number> {
  try {
    const res = await queryFetch<{
      data: Record<string, Array<{ key: string; value: string | number | null }>>;
    }>("/backend/admin/settings");
    const rows = Object.values(res.data ?? {}).flat();
    const row = rows.find((r) => r.key === "tax_rate");
    if (!row || row.value === null || row.value === "") return DEFAULT_POS_TAX_RATE;
    const parsed = Number(row.value);
    return Number.isFinite(parsed) ? parsed : DEFAULT_POS_TAX_RATE;
  } catch {
    // نرخ پیش‌فرض باید با TaxService::DEFAULT_RATE در بک‌اند یکسان باشد.
    return DEFAULT_POS_TAX_RATE;
  }
}

/** نرخ مالیات فعلی فروشگاه (برای محاسبه قابل پرداخت در POS) */
export function usePosTaxRate() {
  return useQuery({
    queryKey: ["admin", "pos", "tax-rate"],
    queryFn: fetchPosTaxRate,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

async function fetchPosOrder(id: number | string): Promise<PosOrder> {
  const res = await queryFetch<{ data: PosOrder }>(
    `/backend/admin/pos/orders/${id}`
  );
  return res.data;
}

/** جزئیات یک فاکتور حضوری */
export function usePosOrder(id: number | string | null) {
  return useQuery({
    queryKey: queryKeys.admin.posOrder(id ?? 0),
    queryFn: () => fetchPosOrder(id as number | string),
    enabled: id !== null && id !== undefined,
    staleTime: 10 * 1000,
  });
}

async function fetchPosOrderRevisions(
  id: number | string
): Promise<PosOrderRevision[]> {
  const res = await queryFetch<{ data: PosOrderRevision[] }>(
    `/backend/admin/pos/orders/${id}/revisions`
  );
  return res.data;
}

export function usePosOrderRevisions(id: number | string | null) {
  return useQuery({
    queryKey: queryKeys.admin.posOrderRevisions(id ?? 0),
    queryFn: () => fetchPosOrderRevisions(id as number | string),
    enabled: id !== null && id !== undefined,
    staleTime: 10 * 1000,
  });
}

async function createPosSale(
  payload: PosCreateSalePayload
): Promise<PosOrder> {
  const res = await queryFetch<{ data: PosOrder; message?: string }>(
    "/backend/admin/pos/orders",
    {
      method: "POST",
      body: JSON.stringify(payload),
      timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
    }
  );
  return res.data;
}

/** ثبت فروش حضوری */
export function useCreatePosSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createPosSale,
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: ["admin", "pos"] });
      qc.invalidateQueries({ queryKey: queryKeys.admin.orders() });
      invalidatePosCustomerWallet(qc, order.wallet_customer_id);
      // کسر موجودی — لیست/جزئیات محصولات در پنل مدیریت تازه شود
      qc.invalidateQueries({ queryKey: queryKeys.admin.products() });
      qc.invalidateQueries({ queryKey: ["admin", "product"] });
    },
  });
}

async function addPosPayment({
  orderId,
  method,
  amount,
  reference,
}: {
  orderId: number | string;
  method: PosPaymentMethod;
  amount: number;
  reference?: string;
}): Promise<PosOrder> {
  const res = await queryFetch<{ data: PosOrder; message?: string }>(
    `/backend/admin/pos/orders/${orderId}/payments`,
    {
      method: "POST",
      body: JSON.stringify({ method, amount, reference }),
      timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
    }
  );
  return res.data;
}

/** افزودن پرداخت به یک فاکتور حضوری (تسویه نسیه) */
export function useAddPosPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addPosPayment,
    onSuccess: (order, { orderId }) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.posOrder(orderId) });
      qc.invalidateQueries({ queryKey: ["admin", "pos"] });
      invalidatePosCustomerWallet(qc, order.wallet_customer_id);
    },
  });
}

async function cancelPosSale(orderId: number | string): Promise<PosOrder> {
  const res = await queryFetch<{ data: PosOrder; message?: string }>(
    `/backend/admin/pos/orders/${orderId}/cancel`,
    {
      method: "POST",
      timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
    }
  );
  return res.data;
}

interface UpdatePosSaleBody {
  items: PosCreateSalePayload["items"];
  reason: string;
  payments?: PosCreateSalePayload["payments"];
  /** پرداخت به مشتری — بازپرداخت مبلغ اضافه وقتی جمع فاکتور با ویرایش کم شده است */
  payouts?: { method: PosPaymentMethod; amount: number }[];
  payout_reference?: string;
  sale_type?: PosCreateSalePayload["sale_type"];
  customer?: PosCreateSalePayload["customer"];
  discount_amount?: number;
  tax_rate?: number;
}

async function updatePosSale(
  orderId: number | string,
  body: UpdatePosSaleBody
): Promise<PosOrder> {
  const res = await queryFetch<{ data: PosOrder; message?: string }>(
    `/backend/admin/pos/orders/${orderId}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
      timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
    }
  );
  return res.data;
}

/** ویرایش یک فاکتور حضوری (اقلام/تخفیف + پرداخت جدید) */
export function useUpdatePosSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      body,
    }: {
      orderId: number | string;
      body: UpdatePosSaleBody;
    }) => updatePosSale(orderId, body),
    onSuccess: (order, { orderId }) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.posOrder(orderId) });
      qc.invalidateQueries({
        queryKey: queryKeys.admin.posOrderRevisions(orderId),
      });
      qc.invalidateQueries({ queryKey: ["admin", "pos"] });
      qc.invalidateQueries({ queryKey: queryKeys.admin.orders() });
      invalidatePosCustomerWallet(qc, order.wallet_customer_id);
      // تغییر موجودی — لیست/جزئیات محصولات تازه شود
      qc.invalidateQueries({ queryKey: queryKeys.admin.products() });
      qc.invalidateQueries({ queryKey: ["admin", "product"] });
    },
  });
}

/** ابطال فاکتور حضوری + برگشت موجودی */
export function useCancelPosSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: cancelPosSale,
    onSuccess: (_data, orderId) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.posOrder(orderId) });
      qc.invalidateQueries({ queryKey: ["admin", "pos"] });
      qc.invalidateQueries({ queryKey: queryKeys.admin.orders() });
      // برگشت موجودی — لیست/جزئیات محصولات تازه شود
      qc.invalidateQueries({ queryKey: queryKeys.admin.products() });
      qc.invalidateQueries({ queryKey: ["admin", "product"] });
    },
  });
}
