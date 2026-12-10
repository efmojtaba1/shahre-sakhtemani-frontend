import type { AdminProductShippingMapZone, AdminProductVariantDraft } from "@/types/admin-product-catalog";


export const DRAFT_KEY = "product-form-draft";

/** تصویر گالری در پیش‌نویس — فقط فیلدهای قابل JSON شدن (بدون File) */
export type ProductFormDraftGalleryItem = {
  id: string;
  url: string;
  persistedUrl?: string;
  alt?: string;
};

/** محتوای پیش‌نویس فرم محصول — فقط فیلدهایی که کاربر وارد کرده */
export type ProductFormDraft = {
  name: string;
  description: string;
  saleType: "retail" | "wholesale";
  creditSale: boolean;
  stepsText: string;
  categoryId: number | null;
  fixedValues: Record<number, number[]>;
  variants: AdminProductVariantDraft[];
  activeTab: number;
  gallery: ProductFormDraftGalleryItem[];
  mainImageIndex: number;
  packagingIds: number[];
  shippingRuleIds: number[];
  shippingScope: "iran_all" | "map";
  shippingMapZone: AdminProductShippingMapZone | null;
};

export function readDraftStore(): Record<string, ProductFormDraft> {
  return JSON.parse(
    window.sessionStorage.getItem(DRAFT_KEY) ?? "{}"
  ) as Record<string, ProductFormDraft>;
}

/** نوشتن پیش‌نویس در sessionStorage (در محیط کلاینت) */
export function saveProductDraft(scope: string, draft: ProductFormDraft) {
  if (typeof window === "undefined") return;
  try {
    const all = readDraftStore();
    all[scope] = draft;
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(all));
  } catch {
    // فضای ذخیره‌سازی در دسترس نیست — نادیده می‌گیریم
  }
}

/** خواندن پیش‌نویس (بدون حذف — پیش‌نویس تا ثبت موفق زنده می‌ماند) */
export function loadProductDraft(scope: string): ProductFormDraft | null {
  if (typeof window === "undefined") return null;
  try {
    return readDraftStore()[scope] ?? null;
  } catch {
    return null;
  }
}

/** پاک‌کردن پیش‌نویس پس از ثبت موفق محصول */
export function clearProductDraft(scope: string) {
  if (typeof window === "undefined") return;
  try {
    const all = readDraftStore();
    if (!(scope in all)) return;
    delete all[scope];
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(all));
  } catch {
    // فضای ذخیره‌سازی در دسترس نیست — نادیده می‌گیریم
  }
}

