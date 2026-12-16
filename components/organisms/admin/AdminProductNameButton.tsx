"use client";

import { useState } from "react";
import { AdminPosProductInfoModal } from "@/components/organisms/admin/AdminPosProductInfoModal";
import { fetchPosProduct, fetchPosProducts } from "@/hooks/queries/use-pos";
import { appToast } from "@/lib/toast";
import type { PosSearchProduct } from "@/types/pos";

/** یک محصول/تنوع انتخاب شده از کاتالوگ در فرم های فروشگاه */
export interface AdminCatalogItem {
  product_id: number;
  variation_id?: number | null;
  name?: string | null;
  variation_label?: string | null;
}

interface AdminProductNameButtonProps {
  name: string | null;
  /** محصول/تنوع دقیق ثبت شده همراه رکورد */
  productId?: number | null;
  variationId?: number | null;
  /** چند انتخاب کاتالوگ (فرم های جدید) - اولین آیتم ملاک است */
  items?: AdminCatalogItem[] | null;
  className?: string;
}

/**
 * یکسان سازی نام محصول برای تطبیق دقیق: ی/ك عربی، نیم فاصله، ارقام فارسی و علائم.
 * نام محصول استعلام متن آزاد است؛ بدون این کار «سیمان تیپ ۲» با «سیمان تیپ 2» یکی دیده نمی شد.
 */
function normalizeProductName(value: string): string {
  return value
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\u200e\u200f]/g, " ")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[()\[\]{}،,؛;:.!?؟«»"'\-_/\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/**
 * نام محصول در جدول های ادمین (استعلام ها، درخواست های صادرات): کلیک = همان مودال
 * اطلاعات محصول صندوق فروش. اگر شناسه محصول همراه رکورد باشد دقیقا همان محصول
 * (و تنوعش) باز می شود؛ رکوردهای قدیمی تر فقط نام دارند و با جستجوی نامی پیدا می شوند.
 */
export function AdminProductNameButton({
  name,
  productId,
  variationId,
  items,
  className,
}: AdminProductNameButtonProps) {
  /** مودال اطلاعات محصول (همان مودال صندوق فروش) */
  const [infoProduct, setInfoProduct] = useState<PosSearchProduct | null>(null);
  /** تنوع انتخاب شده - در مودال هایلایت می شود */
  const [infoVariationId, setInfoVariationId] = useState<number | null>(null);
  const [infoLoading, setInfoLoading] = useState(false);
  /** چند محصول هم نام پیدا شد؟ کاربر خودش محصول درست را انتخاب می کند */
  const [infoCandidates, setInfoCandidates] = useState<{
    query: string;
    items: PosSearchProduct[];
  } | null>(null);
  const [infoPickerLoading, setInfoPickerLoading] = useState(false);

  if (!name && !productId && !items?.length) return "—";

  /** شناسه های ثبت شده از فرم های جدید: پراپ ها، وگرنه اولین آیتم */
  const exactProductId = productId ?? items?.[0]?.product_id ?? null;
  const exactVariationId = variationId ?? items?.[0]?.variation_id ?? null;

  /**
   * نام محصول استعلام متن آزاد است (نه شناسه) و جستجوی صندوق فروش فقط
   * زیررشته کامل را می بیند؛ چند شکل از همان نام به ترتیب امتحان می شود
   * (ارقام فارسی، متن یکسان شده، دو کلمه اول، کلمه اول).
   */
  async function searchInquiryProduct(query: string): Promise<PosSearchProduct[]> {
    const normalized = normalizeProductName(query);
    const faDigits = normalized.replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
    const tokens = faDigits.split(" ").filter((token) => token.length > 1);
    const attempts = [
      faDigits,
      normalized,
      tokens.slice(0, 2).join(" "),
      tokens[0] ?? "",
    ].filter((q, index, arr) => q.length > 1 && arr.indexOf(q) === index);

    for (const q of attempts) {
      const results = await fetchPosProducts(q.slice(0, 64));
      if (results.length > 0) return results;
    }
    return [];
  }

  /**
   * رکورد جدید شناسه محصول و تنوع را همراه دارد → همان محصول دقیق باز می شود.
   * رکوردهای قدیمی فقط نام دارند؛ برای آن ها با نام جستجو می شود و اگر یک محصول
   * مشخص بود مودال باز می شود، وگرنه لیست انتخاب تا اطلاعات اشتباه نمایش داده نشود.
   */
  async function openProductInfo() {
    if (infoLoading) return;

    if (exactProductId) {
      setInfoLoading(true);
      try {
        const product = await fetchPosProduct(exactProductId);
        if (!product) {
          appToast.error("محصول موردنظر پیدا نشد");
          return;
        }
        setInfoVariationId(exactVariationId ?? null);
        setInfoProduct(product);
      } catch (err) {
        appToast.error(err instanceof Error ? err.message : "خطا در دریافت اطلاعات محصول");
      } finally {
        setInfoLoading(false);
      }
      return;
    }

    const q = (name ?? "").trim();
    if (!q) return;
    setInfoLoading(true);
    try {
      const results = await searchInquiryProduct(q);
      if (results.length === 0) {
        appToast.error("محصولی با این نام پیدا نشد");
        return;
      }
      const normalizedQuery = normalizeProductName(q);
      const exact = results.filter((p) => normalizeProductName(p.name) === normalizedQuery);
      if (exact.length === 1) {
        setInfoVariationId(null);
        setInfoProduct(exact[0]);
        return;
      }
      if (results.length === 1) {
        setInfoVariationId(null);
        setInfoProduct(results[0]);
        return;
      }
      setInfoCandidates({ query: q, items: results });
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "خطا در دریافت اطلاعات محصول");
    } finally {
      setInfoLoading(false);
    }
  }

  /** جستجوی دستی داخل لیست انتخاب (وقتی نام رکورد با نام محصول یکی نیست) */
  async function searchProductCandidates(query: string) {
    const q = query.trim();
    if (!q || infoPickerLoading) return;
    setInfoPickerLoading(true);
    try {
      const results = await fetchPosProducts(q.slice(0, 64));
      setInfoCandidates({ query, items: results });
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "خطا در دریافت اطلاعات محصول");
    } finally {
      setInfoPickerLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={infoLoading}
        onClick={(e) => {
          e.stopPropagation();
          void openProductInfo();
        }}
        title={name ?? ""}
        className={`max-w-full cursor-pointer truncate text-start text-orange-300 hover:underline ${
          infoLoading ? "animate-pulse" : ""
        } ${className ?? ""}`}
      >
        {name || `محصول #${exactProductId}`}
      </button>

      {infoProduct ? (
        <AdminPosProductInfoModal
          product={infoProduct}
          highlightVariationId={infoVariationId ?? undefined}
          onClose={() => {
            setInfoProduct(null);
            setInfoVariationId(null);
          }}
        />
      ) : null}

      {/* چند محصول با نام مشابه - انتخاب دقیق همان محصولی که روی آن کلیک شده */}
      {infoCandidates ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px] sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="انتخاب محصول"
          onClick={() => setInfoCandidates(null)}
        >
          <div
            className="flex max-h-[70vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-100 p-4 dark:border-white/10">
              <h2 className="min-w-0 truncate font-dana-demibold text-base text-zinc-800 dark:text-white">
                انتخاب محصول برای «{infoCandidates.query}»
              </h2>
              <button
                type="button"
                onClick={() => setInfoCandidates(null)}
                aria-label="بستن"
                className="shrink-0 rounded-lg px-2 py-1 text-gray-400 transition hover:text-zinc-700 dark:hover:text-white"
              >
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void searchProductCandidates(infoCandidates.query);
              }}
              className="flex shrink-0 items-center gap-2 border-b border-gray-100 p-3 dark:border-white/10"
            >
              <input
                value={infoCandidates.query}
                onChange={(e) =>
                  setInfoCandidates((prev) =>
                    prev ? { ...prev, query: e.target.value } : prev
                  )
                }
                placeholder="نام محصول را جستجو کنید"
                className="h-10 min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 outline-none transition-all placeholder:text-gray-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
              />
              <button
                type="submit"
                disabled={infoPickerLoading}
                className="h-10 shrink-0 rounded-xl border border-gray-200 px-3 text-xs text-zinc-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5"
              >
                {infoPickerLoading ? "..." : "جستجو"}
              </button>
            </form>
            <div className="scrollbar-ghost me-1 min-h-0 flex-1 overflow-y-auto p-2">
              {infoCandidates.items.length === 0 ? (
                <p className="p-4 text-center text-sm text-gray-500">
                  محصولی با این نام پیدا نشد
                </p>
              ) : null}
              {infoCandidates.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setInfoCandidates(null);
                    setInfoVariationId(null);
                    setInfoProduct(item);
                  }}
                  className="flex w-full flex-col gap-0.5 rounded-xl p-2.5 text-start transition hover:bg-gray-50 dark:hover:bg-white/5"
                >
                  <span className="block w-full truncate text-sm font-dana text-zinc-700 dark:text-white">
                    {item.name}
                  </span>
                  <span className="block w-full truncate text-[11px] text-gray-500 dark:text-gray-400">
                    {[item.category_name, item.unit_label, item.supplier_name]
                      .filter(Boolean)
                      .join(" • ")}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
