import { MOCK_PRODUCTS } from "@/data/mock-products";
import {
  compareDiscountCodeRange,
  parseDiscountCodeInstant,
} from "@/lib/discount-code-datetime";
import type {
  DiscountCodeTypeDto,
  MockDiscountCode,
  MockFlashSale,
} from "@/data/mock-panel-data";
import {
  flashSaleProductNamesMatch,
  getFlashSaleDisplayStatus,
} from "@/lib/admin-flash-sale-display";
import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { listFlashSales } from "@/lib/server/admin-panel";
import { mem } from "@/lib/server/memory-data";

export interface CouponLineInput {
  product_id: number;
  quantity: number;
  unit_price: number;
  product_name?: string;
  compare_at_unit_price?: number;
  in_flash_sale?: boolean;
}

/** کش: جدول discount_codes واقعاً در DB وجود دارد یا نه */
let discountCodeDbReady: boolean | null = null;

function isDiscountCodeTableMissingError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: string }).code === "P2021"
  );
}

/** Prisma client + جدول migrate شده — وگرنه mock حافظه */
async function usesDiscountCodeDb(): Promise<boolean> {
  if (discountCodeDbReady !== null) return discountCodeDbReady;

  if (!isDatabaseEnabled()) {
    discountCodeDbReady = false;
    return false;
  }

  const hasDelegate =
    typeof (prisma as { discountCode?: { findMany: unknown } }).discountCode
      ?.findMany === "function";
  if (!hasDelegate) {
    discountCodeDbReady = false;
    return false;
  }

  try {
    await prisma.discountCode.findFirst({ select: { id: true } });
    discountCodeDbReady = true;
    return true;
  } catch (err) {
    if (isDiscountCodeTableMissingError(err)) {
      discountCodeDbReady = false;
      return false;
    }
    throw err;
  }
}

export type CouponValidationError =
  | "coupon_not_found"
  | "coupon_inactive"
  | "coupon_expired"
  | "coupon_not_started"
  | "coupon_min_order"
  | "coupon_min_order_eligible"
  | "coupon_flash_sale_only";

export interface CouponValidationResult {
  valid: boolean;
  discount: number;
  error?: CouponValidationError;
  coupon?: MockDiscountCode;
}

function mapDiscountCodeRow(row: {
  id: number;
  code: string;
  type: string;
  value: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  startsAt: Date;
  endsAt: Date;
  isActive: boolean;
  usageCount: number;
}): MockDiscountCode {
  return {
    id: row.id,
    code: row.code,
    type: row.type as DiscountCodeTypeDto,
    value: row.value,
    min_order_amount: row.minOrderAmount,
    max_discount_amount: row.maxDiscountAmount,
    starts_at: row.startsAt.toISOString(),
    ends_at: row.endsAt.toISOString(),
    is_active: row.isActive,
    usage_count: row.usageCount,
  };
}

function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

function parseDateRange(startsAt: string, endsAt: string): { starts: Date; ends: Date } {
  const starts = parseDiscountCodeInstant(startsAt, "start");
  const ends = parseDiscountCodeInstant(endsAt, "end");
  if (Number.isNaN(starts.getTime()) || Number.isNaN(ends.getTime())) {
    throw new Error("invalid_discount_code_dates");
  }
  if (compareDiscountCodeRange(startsAt, endsAt) > 0) {
    throw new Error("invalid_discount_code_dates");
  }
  return { starts, ends };
}

export function computeCouponDiscount(
  coupon: MockDiscountCode,
  subtotal: number,
  now = new Date()
): CouponValidationResult {
  if (!coupon.is_active) {
    return { valid: false, discount: 0, error: "coupon_inactive", coupon };
  }

  const starts = parseDiscountCodeInstant(coupon.starts_at, "start");
  const ends = parseDiscountCodeInstant(coupon.ends_at, "end");

  if (now < starts) {
    return { valid: false, discount: 0, error: "coupon_not_started", coupon };
  }
  if (now > ends) {
    return { valid: false, discount: 0, error: "coupon_expired", coupon };
  }
  if (subtotal < coupon.min_order_amount) {
    return { valid: false, discount: 0, error: "coupon_min_order", coupon };
  }

  let discount = 0;
  if (coupon.type === "percent") {
    discount = Math.round((subtotal * coupon.value) / 100);
  } else {
    discount = coupon.value;
  }

  if (coupon.max_discount_amount != null && coupon.max_discount_amount > 0) {
    discount = Math.min(discount, coupon.max_discount_amount);
  }
  discount = Math.min(discount, subtotal);

  return { valid: true, discount, coupon };
}

export async function listDiscountCodes(): Promise<MockDiscountCode[]> {
  if (!(await usesDiscountCodeDb())) {
    return [...mem.discountCodes].sort((a, b) => b.id - a.id);
  }

  const rows = await prisma.discountCode.findMany({ orderBy: { id: "desc" } });
  return rows.map(mapDiscountCodeRow);
}

export async function findDiscountCodeByCode(
  code: string
): Promise<MockDiscountCode | null> {
  const normalized = normalizeCode(code);
  if (!normalized) return null;

  if (!(await usesDiscountCodeDb())) {
    return (
      mem.discountCodes.find((c) => normalizeCode(c.code) === normalized) ?? null
    );
  }

  const row = await prisma.discountCode.findUnique({
    where: { code: normalized },
  });
  return row ? mapDiscountCodeRow(row) : null;
}

async function getProductSlugForCoupon(productId: number): Promise<string | null> {
  if (isDatabaseEnabled()) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { slug: true },
    });
    return product?.slug ?? null;
  }

  return (
    Object.values(MOCK_PRODUCTS).find((p) => p.id === productId)?.slug ?? null
  );
}

async function getProductNameForCoupon(
  productId: number
): Promise<string | null> {
  if (isDatabaseEnabled()) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { nameFa: true },
    });
    return product?.nameFa ?? null;
  }

  const product = Object.values(MOCK_PRODUCTS).find((p) => p.id === productId);
  return product?.name ?? null;
}

function isMockCatalogFlashSaleActive(slug: string | null, now: Date): boolean {
  if (!slug) return false;
  const extras = MOCK_PRODUCTS[slug];
  if (!extras?.flash_sale_ends_at) return false;
  return new Date(extras.flash_sale_ends_at) > now;
}

async function collectExactProductNamesForCoupon(
  line: CouponLineInput
): Promise<string[]> {
  const names = new Set<string>();
  const fromDb = await getProductNameForCoupon(line.product_id);
  if (fromDb?.trim()) names.add(fromDb.trim());

  const fromLine = line.product_name?.trim();
  if (fromLine) names.add(fromLine);

  return [...names];
}

function flashSaleMatchesProductNameExact(
  saleProductName: string,
  productName: string
): boolean {
  const saleKey = saleProductName.trim().toLowerCase();
  const productKey = productName.trim().toLowerCase();
  return saleKey.length > 0 && saleKey === productKey;
}

/** DB + mock — وقتی جدول flash_sales خالی یا ناهماهنگ است */
async function listFlashSalesForCoupon(): Promise<MockFlashSale[]> {
  const dbSales = await listFlashSales();
  if (!isDatabaseEnabled()) return dbSales;

  const supplemented = [...dbSales];
  for (const mockSale of mem.flashSales) {
    const covered = dbSales.some((db) =>
      flashSaleProductNamesMatch(db.product_name, mockSale.product_name)
    );
    if (!covered) supplemented.push(mockSale);
  }
  return supplemented;
}

async function isCouponLineInActiveFlashSale(
  line: CouponLineInput,
  sales: MockFlashSale[],
  now: Date
): Promise<boolean> {
  if (line.in_flash_sale) return true;

  const slug = await getProductSlugForCoupon(line.product_id);
  if (isMockCatalogFlashSaleActive(slug, now)) return true;

  const names = await collectExactProductNamesForCoupon(line);
  for (const sale of sales) {
    if (getFlashSaleDisplayStatus(sale, now) !== "active") continue;
    for (const name of names) {
      if (flashSaleMatchesProductNameExact(sale.product_name, name)) {
        return true;
      }
    }
  }

  return false;
}

/** مبلغ مشمول کد تخفیف — بدون اقلام در فروش ویژه فعال */
export async function computeCouponEligibleSubtotal(
  items: CouponLineInput[]
): Promise<number> {
  const sales = await listFlashSalesForCoupon();
  const now = new Date();
  let total = 0;

  for (const line of items) {
    if (await isCouponLineInActiveFlashSale(line, sales, now)) {
      continue;
    }

    total += Math.round(line.unit_price) * line.quantity;
  }

  return total;
}

export async function validateCouponForCheckout(
  code: string,
  subtotal: number,
  items?: CouponLineInput[]
): Promise<CouponValidationResult> {
  const coupon = await findDiscountCodeByCode(code);
  if (!coupon) {
    return { valid: false, discount: 0, error: "coupon_not_found" };
  }

  const eligibleSubtotal =
    items && items.length > 0
      ? await computeCouponEligibleSubtotal(items)
      : subtotal;

  if (items && items.length > 0 && subtotal > 0 && eligibleSubtotal <= 0) {
    return {
      valid: false,
      discount: 0,
      error: "coupon_flash_sale_only",
      coupon,
    };
  }

  const result = computeCouponDiscount(coupon, eligibleSubtotal);

  if (
    !result.valid &&
    result.error === "coupon_min_order" &&
    items &&
    items.length > 0 &&
    eligibleSubtotal < subtotal
  ) {
    return { ...result, error: "coupon_min_order_eligible" };
  }

  return result;
}

export async function createDiscountCode(input: {
  code: string;
  type: DiscountCodeTypeDto;
  value: number;
  min_order_amount?: number;
  max_discount_amount?: number | null;
  starts_at: string;
  ends_at: string;
  is_active?: boolean;
}): Promise<MockDiscountCode> {
  const code = normalizeCode(input.code);
  if (!code) throw new Error("invalid_discount_code_input");

  const type = input.type;
  if (type !== "percent" && type !== "fixed") {
    throw new Error("invalid_discount_code_input");
  }

  const value = Math.round(input.value);
  if (type === "percent" && (value < 1 || value > 99)) {
    throw new Error("invalid_discount_code_value");
  }
  if (type === "fixed" && value < 1) {
    throw new Error("invalid_discount_code_value");
  }

  const minOrderAmount = Math.max(0, Math.round(input.min_order_amount ?? 0));
  const maxDiscountAmount =
    input.max_discount_amount != null && input.max_discount_amount > 0
      ? Math.round(input.max_discount_amount)
      : null;

  const { starts, ends } = parseDateRange(input.starts_at, input.ends_at);

  if (!(await usesDiscountCodeDb())) {
    const duplicate = mem.discountCodes.some(
      (c) => normalizeCode(c.code) === code
    );
    if (duplicate) throw new Error("discount_code_exists");

    const row: MockDiscountCode = {
      id: Date.now(),
      code,
      type,
      value,
      min_order_amount: minOrderAmount,
      max_discount_amount: maxDiscountAmount,
      starts_at: starts.toISOString(),
      ends_at: ends.toISOString(),
      is_active: input.is_active !== false,
      usage_count: 0,
    };
    mem.discountCodes.unshift(row);
    return row;
  }

  try {
    const row = await prisma.discountCode.create({
      data: {
        code,
        type,
        value,
        minOrderAmount,
        maxDiscountAmount,
        startsAt: starts,
        endsAt: ends,
        isActive: input.is_active !== false,
      },
    });
    return mapDiscountCodeRow(row);
  } catch {
    throw new Error("discount_code_exists");
  }
}

export async function updateDiscountCode(
  id: number,
  input: {
    code?: string;
    type?: DiscountCodeTypeDto;
    value?: number;
    min_order_amount?: number;
    max_discount_amount?: number | null;
    starts_at?: string;
    ends_at?: string;
    is_active?: boolean;
  }
): Promise<MockDiscountCode> {
  if (!(await usesDiscountCodeDb())) {
    const idx = mem.discountCodes.findIndex((c) => c.id === id);
    if (idx < 0) throw new Error("discount_code_not_found");

    const current = mem.discountCodes[idx];
    const nextCode =
      input.code != null ? normalizeCode(input.code) : current.code;
    if (!nextCode) throw new Error("invalid_discount_code_input");

    const duplicate = mem.discountCodes.some(
      (c) => c.id !== id && normalizeCode(c.code) === nextCode
    );
    if (duplicate) throw new Error("discount_code_exists");

    const type = input.type ?? current.type;
    const value = Math.round(input.value ?? current.value);
    if (type === "percent" && (value < 1 || value > 99)) {
      throw new Error("invalid_discount_code_value");
    }
    if (type === "fixed" && value < 1) {
      throw new Error("invalid_discount_code_value");
    }

    const startsAt = input.starts_at ?? current.starts_at;
    const endsAt = input.ends_at ?? current.ends_at;
    parseDateRange(startsAt, endsAt);

    const updated: MockDiscountCode = {
      ...current,
      code: nextCode,
      type,
      value,
      min_order_amount: Math.max(
        0,
        Math.round(input.min_order_amount ?? current.min_order_amount)
      ),
      max_discount_amount:
        input.max_discount_amount !== undefined
          ? input.max_discount_amount != null && input.max_discount_amount > 0
            ? Math.round(input.max_discount_amount)
            : null
          : current.max_discount_amount,
      starts_at: startsAt,
      ends_at: endsAt,
      is_active: input.is_active ?? current.is_active,
    };
    mem.discountCodes[idx] = updated;
    return updated;
  }

  const existing = await prisma.discountCode.findUnique({ where: { id } });
  if (!existing) throw new Error("discount_code_not_found");

  const type = (input.type ?? existing.type) as DiscountCodeTypeDto;
  const value = Math.round(input.value ?? existing.value);
  if (type === "percent" && (value < 1 || value > 99)) {
    throw new Error("invalid_discount_code_value");
  }
  if (type === "fixed" && value < 1) {
    throw new Error("invalid_discount_code_value");
  }

  const startsAt = input.starts_at ?? existing.startsAt.toISOString();
  const endsAt = input.ends_at ?? existing.endsAt.toISOString();
  const { starts, ends } = parseDateRange(startsAt, endsAt);

  const code =
    input.code != null ? normalizeCode(input.code) : existing.code;
  if (!code) throw new Error("invalid_discount_code_input");

  try {
    const row = await prisma.discountCode.update({
      where: { id },
      data: {
        code,
        type,
        value,
        minOrderAmount: Math.max(
          0,
          Math.round(input.min_order_amount ?? existing.minOrderAmount)
        ),
        maxDiscountAmount:
          input.max_discount_amount !== undefined
            ? input.max_discount_amount != null && input.max_discount_amount > 0
              ? Math.round(input.max_discount_amount)
              : null
            : existing.maxDiscountAmount,
        startsAt: starts,
        endsAt: ends,
        isActive: input.is_active ?? existing.isActive,
      },
    });
    return mapDiscountCodeRow(row);
  } catch {
    throw new Error("discount_code_exists");
  }
}

export async function deleteDiscountCode(id: number): Promise<boolean> {
  if (!(await usesDiscountCodeDb())) {
    const idx = mem.discountCodes.findIndex((c) => c.id === id);
    if (idx < 0) return false;
    mem.discountCodes.splice(idx, 1);
    return true;
  }

  try {
    await prisma.discountCode.delete({ where: { id } });
    return true;
  } catch {
    return false;
  }
}

export async function incrementDiscountCodeUsage(id: number): Promise<void> {
  if (!(await usesDiscountCodeDb())) {
    const row = mem.discountCodes.find((c) => c.id === id);
    if (row) row.usage_count += 1;
    return;
  }

  await prisma.discountCode.update({
    where: { id },
    data: { usageCount: { increment: 1 } },
  });
}
