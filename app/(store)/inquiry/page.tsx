"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthSheet, Field, PrimaryButton } from "@/components/auth/AuthKit";
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";
import { productsApi, type Product } from "@/lib/api/products";

/** تنوع کالا در پاسخ جزئیات محصول (ProductVariationResource) */
interface ShopVariation {
  id: number;
  sku?: string | null;
  price?: number | string;
  final_price?: number | string;
  attributes?: { attribute_name?: string | null; value?: string | null }[];
}

/** برچسب خوانا برای تنوع: مقادیر ویژگی‌ها، وگرنه SKU */
function variationLabel(variation: ShopVariation): string {
  const attrs = (variation.attributes ?? [])
    .map((attr) => attr.value)
    .filter(Boolean)
    .join(" / ");
  return attrs || variation.sku || `تنوع ${variation.id}`;
}

/**
 * استعلام قیمت per UX doc (lines 150-168):
 * فرم برای کالاهایی که در سایت نیست — مشخصات + مقدار → پاسخ تلفنی/پیامکی.
 * First field: عمده/خورده (per doc line 348 — همه فرم‌ها با این شروع می‌شوند).
 */
export default function InquiryPage() {
  const router = useRouter();
  const [saleType, setSaleType] = useState<"عمده" | "خورده">("عمده");
  const [product, setProduct] = useState("");
  /** محصول انتخاب‌شده از کاتالوگ — شناسه‌اش همراه استعلام ارسال می‌شود */
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productResults, setProductResults] = useState<Product[]>([]);
  const [productSearching, setProductSearching] = useState(false);
  const [productListOpen, setProductListOpen] = useState(false);
  /** تنوع‌های همان محصول انتخاب‌شده (از endpoint جزئیات) */
  const [variations, setVariations] = useState<ShopVariation[]>([]);
  const [variationId, setVariationId] = useState<number | null>(null);
  const [spec, setSpec] = useState("");
  const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("کیسه ۵۰ کیلویی");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  // جستجوی محصولات کاتالوگ برای پیشنهاد لیست زیر فیلد نام کالا (با تاخیر)
  useEffect(() => {
    const q = product.trim();
    if (selectedProduct) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (q.length < 2) {
        if (!cancelled) {
          setProductResults([]);
          setProductSearching(false);
        }
        return;
      }
      setProductSearching(true);
      try {
        const res = await productsApi.list({ search: q, per_page: 6 });
        if (!cancelled) setProductResults(res.data ?? []);
      } catch {
        if (!cancelled) setProductResults([]);
      } finally {
        if (!cancelled) setProductSearching(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [product, selectedProduct]);

  /** انتخاب محصول از لیست پیشنهاد: شناسه محصول + تنوع‌هایش را نگه می‌داریم */
  const pickProduct = async (item: Product) => {
    setProduct(item.title);
    setSelectedProduct(item);
    setProductListOpen(false);
    setProductResults([]);
    setVariations([]);
    setVariationId(item.default_variation_id ?? null);
    try {
      const res = await productsApi.single(item.id);
      const full = ((res as { data?: Product }).data ?? res) as Product;
      const list = (Array.isArray(full.variations) ? full.variations : []) as ShopVariation[];
      setVariations(list);
      setVariationId((prev) =>
        prev != null && list.some((v) => v.id === prev)
          ? prev
          : full.default_variation_id ?? list[0]?.id ?? null
      );
    } catch {
      // جزئیات تنوع‌ها گرفته نشد؛ خود محصول (product_id) ثبت می‌شود
    }
  };

  const submit = async () => {
    if (!product.trim() || !isValidIranMobile(phone)) {
      setError("نام کالا و شماره همراه معتبر را وارد کنید");
      return;
    }
    setBusy(true);
    setError(null);
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
    try {
      const res = await fetch(`${apiBase}/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8", Accept: "application/json" },
        body: JSON.stringify({
          sale_type: saleType, product, spec: spec || undefined,
          qty: qty || undefined, unit, name, phone: normalizeIranMobile(phone),
          // اگر کالا از کاتالوگ انتخاب شده باشد، همان محصول و تنوع دقیق ثبت می‌شود
          product_id: selectedProduct?.id,
          variation_id: variationId ?? undefined,
        }),
      });
      if (!res.ok) throw new Error();
      setDone(true);
    } catch {
      setError("خطا در ثبت — دوباره تلاش کنید");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSheet title="استعلام قیمت" onClose={() => router.push("/")}>
      {done ? (
        <div className="space-y-4 py-8 text-center">
          <span className="text-5xl">📋</span>
          <p className="text-lg font-bold text-ink">استعلام شما ثبت شد</p>
          <p className="text-sm leading-6 text-ink-secondary">
            کارشناسان ما حداکثر تا ۲ ساعت کاری آینده از طریق تماس تلفنی یا پیامک،
            قیمت استعلام‌شده را به شما اعلام می‌کنند.
          </p>
          <PrimaryButton onClick={() => router.push("/")} className="h-12 w-full">
            بازگشت به فروشگاه
          </PrimaryButton>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-center text-sm leading-6 text-ink-secondary">
            کالای مد نظرتان در سایت نیست؟ مشخصات را ثبت کنید تا قیمت را برایتان استعلام کنیم
            — از کارخانه‌های طرف قرارداد.
          </p>

          {/* عمده/خورده — اولین فیلد طبق doc */}
          <div className="flex rounded-2xl bg-field p-1">
            {(["عمده", "خورده"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setSaleType(t)}
                className={`h-10 flex-1 rounded-xl text-sm font-bold transition-all ${
                  saleType === t ? "bg-white text-brand shadow" : "text-ink-secondary"
                }`}
              >
                {t === "عمده" ? "خرید عمده" : "خرید خورده"}
              </button>
            ))}
          </div>

          <Field
            label="نام کالا"
            placeholder="مثلاً سیمان پوزولانی تیپ ۲"
            value={product}
            onChange={(e) => {
              setProduct(e.target.value);
              setProductListOpen(true);
              // با تغییر دستی متن، اتصال به محصول کاتالوگ پاک می‌شود
              if (selectedProduct) {
                setSelectedProduct(null);
                setVariations([]);
                setVariationId(null);
              }
            }}
            onFocus={() => setProductListOpen(true)}
          />
          {productListOpen && !selectedProduct && (productSearching || productResults.length > 0) && (
            <div className="max-h-48 overflow-y-auto rounded-2xl border border-border-subtle bg-white p-1 shadow-sm">
              {productSearching && (
                <p className="px-3 py-2 text-xs text-ink-muted">در حال جستجو...</p>
              )}
              {productResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void pickProduct(item)}
                  className="block w-full truncate rounded-xl px-3 py-2 text-right text-sm text-ink transition-colors hover:bg-field"
                >
                  {item.title}
                </button>
              ))}
            </div>
          )}
          {selectedProduct && variations.length > 0 && (
            <div>
              <label className="mb-2 block text-right text-sm text-ink-secondary">تنوع کالا :</label>
              <select
                value={variationId ?? ""}
                onChange={(e) => setVariationId(e.target.value ? Number(e.target.value) : null)}
                className="h-12 w-full rounded-2xl bg-field px-4 text-sm text-ink outline-none"
              >
                {variations.map((variation) => (
                  <option key={variation.id} value={variation.id}>
                    {variationLabel(variation)}
                  </option>
                ))}
              </select>
            </div>
          )}
          <Field label="مشخصات فنی (اختیاری)" placeholder="عیار، برند، محل استفاده..." value={spec} onChange={(e) => setSpec(e.target.value)} />

          <div className="grid grid-cols-2 gap-3">
            <Field label="مقدار" dir="ltr" inputMode="numeric" placeholder="240" value={qty} onChange={(e) => setQty(e.target.value)} />
            <div>
              <label className="mb-2 block text-right text-sm text-ink-secondary">واحد :</label>
              <select value={unit} onChange={(e) => setUnit(e.target.value)} className="h-12 w-full rounded-2xl bg-field px-4 text-sm text-ink outline-none">
                {["کیسه ۵۰ کیلویی", "کیسه ۲۵ کیلویی", "تن (فله)", "پالت", "کامیون تک", "کامیون جفت"].map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </div>
          </div>

          <Field label="نام و نام خانوادگی" value={name} onChange={(e) => setName(e.target.value)} />
          <Field label="شماره همراه" dir="ltr" inputMode="numeric" placeholder="09171234567" value={phone} onChange={(e) => setPhone(e.target.value)} />

          {error && <p className="text-sm text-danger">{error}</p>}
          <PrimaryButton onClick={submit} loading={busy} className="h-12 w-full">
            ثبت درخواست استعلام
          </PrimaryButton>
        </div>
      )}
    </AuthSheet>
  );
}
