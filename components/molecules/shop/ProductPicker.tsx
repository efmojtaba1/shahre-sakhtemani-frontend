"use client";

import { useEffect, useRef, useState } from "react";
import { Field } from "@/components/auth/AuthKit";
import { productsApi, type Product } from "@/lib/api/products";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";

/** تنوع کالا در پاسخ جزئیات محصول (ProductVariationResource) */
export interface ShopVariation {
  id: number;
  sku?: string | null;
  price?: number | string;
  final_price?: number | string;
  attributes?: { attribute_name?: string | null; value?: string | null }[];
}

/** یک انتخاب ثبت‌شده: محصول (و تنوعش) از کاتالوگ سایت */
export interface PickedProduct {
  productId: number;
  variationId: number | null;
  name: string;
  variationLabel: string | null;
  image: string | null;
}

interface ProductPickerProps {
  label: string;
  placeholder?: string;
  /** متن آزاد فیلد — کاربر می‌تواند نام دلخواه هم تایپ کند */
  text: string;
  onTextChange: (value: string) => void;
  /** محصولات انتخاب‌شده از لیست (چندتایی) */
  value: PickedProduct[];
  onChange: (next: PickedProduct[]) => void;
}

/** برچسب خوانا برای تنوع: مقادیر ویژگی‌ها، وگرنه SKU */
function variationLabel(variation: ShopVariation): string {
  const attrs = (variation.attributes ?? [])
    .map((attr) => attr.value)
    .filter(Boolean)
    .join(" / ");
  return attrs || variation.sku || `تنوع ${variation.id}`;
}

/** تصویر محصول با جایگزین تمیز وقتی فایل تصویر روی سرور نیست (۴۰۴) */
function ProductThumb({
  src,
  className = "size-10",
}: {
  src: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-field ${className}`}
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="size-full object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="text-ink-muted"
          aria-hidden
        >
          <path d="M12 2 3 7v10l9 5 9-5V7l-9-5Z" />
          <path d="m3 7 9 5 9-5M12 12v10" />
        </svg>
      )}
    </span>
  );
}

/**
 * فیلد کالا با دو حالت هم‌زمان:
 * - تایپ آزاد نام کالا (برای کالاهایی که در سایت نیستند)
 * - انتخاب چندتایی از محصولات سایت به‌صورت لیست بازشونده، همراه تصویر، نام و تنوع‌ها
 *
 * انتخاب‌ها به‌صورت چیپ زیر فیلد می‌مانند و متن جستجو پس از هر انتخاب پاک می‌شود
 * تا فیلد برای جستجوی بعدی آماده باشد.
 */
export function ProductPicker({
  label,
  placeholder,
  text,
  onTextChange,
  value,
  onChange,
}: ProductPickerProps) {
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  /** تنوع‌های هر محصول، با کش تا هر محصول فقط یک بار جزئیاتش گرفته شود */
  const detailsRef = useRef<Record<number, ShopVariation[]>>({});
  const inflightRef = useRef<Set<number>>(new Set());
  const [details, setDetails] = useState<Record<number, ShopVariation[]>>({});
  const boxRef = useRef<HTMLDivElement>(null);

  // جستجوی محصولات سایت با تاخیر (۳۵۰ms)؛ متن خالی = چند محصول اول
  useEffect(() => {
    if (!open) return;
    const q = text.trim();
    let cancelled = false;
    const timer = window.setTimeout(
      async () => {
        setSearching(true);
        try {
          const res = await productsApi.list(
            q.length >= 2 ? { search: q, per_page: 6 } : { per_page: 6 },
          );
          if (!cancelled) setResults(res.data ?? []);
        } catch {
          if (!cancelled) setResults([]);
        } finally {
          if (!cancelled) setSearching(false);
        }
      },
      q.length >= 2 ? 350 : 0,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [text, open]);

  // جزئیات هر نتیجه (تنوع‌ها)؛ فقط برای محصولاتی که هنوز گرفته نشده‌اند
  useEffect(() => {
    let cancelled = false;
    const missing = results.filter(
      (item) => !(item.id in detailsRef.current) && !inflightRef.current.has(item.id),
    );
    if (missing.length === 0) return;
    missing.forEach((item) => inflightRef.current.add(item.id));
    void Promise.all(
      missing.map(async (item) => {
        let list: ShopVariation[] = [];
        try {
          const res = await productsApi.single(item.id);
          const full = ((res as { data?: Product }).data ?? res) as Product;
          list = Array.isArray(full.variations)
            ? (full.variations as ShopVariation[])
            : [];
        } catch {
          list = [];
        }
        detailsRef.current[item.id] = list;
        inflightRef.current.delete(item.id);
      }),
    ).then(() => {
      if (!cancelled) setDetails({ ...detailsRef.current });
    });
    return () => {
      cancelled = true;
    };
  }, [results]);

  // بستن لیست با کلیک بیرون
  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const isPicked = (productId: number, variationId: number | null) =>
    value.some((item) => item.productId === productId && item.variationId === variationId);

  const toggle = (product: Product, variation: ShopVariation | null) => {
    const variationId = variation?.id ?? null;
    if (isPicked(product.id, variationId)) {
      onChange(
        value.filter(
          (item) => !(item.productId === product.id && item.variationId === variationId),
        ),
      );
    } else {
      onChange([
        ...value,
        {
          productId: product.id,
          variationId,
          name: product.title,
          variationLabel: variation ? variationLabel(variation) : null,
          image: product.main_image ?? null,
        },
      ]);
    }
    // فیلد برای جستجوی بعدی خالی می‌شود؛ نام انتخاب‌ها در چیپ‌ها می‌ماند
    onTextChange("");
  };

  const check = (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
      <path d="m5 13 4 4L19 7" />
    </svg>
  );

  return (
    <div ref={boxRef} className="space-y-2">
      <Field
        label={label}
        placeholder={placeholder}
        value={text}
        onChange={(event) => {
          onTextChange(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
      />

      {open && (
        <div className="max-h-64 overflow-y-auto rounded-2xl border border-border-subtle bg-white p-1 shadow-sm">
          {searching && results.length === 0 ? (
            <p className="px-3 py-3 text-center text-xs text-ink-muted">در حال جستجو...</p>
          ) : results.length === 0 ? (
            <p className="px-3 py-3 text-center text-xs text-ink-muted">محصولی یافت نشد</p>
          ) : (
            results.map((item) => {
              const variations = details[item.id];
              const loadingDetails = variations === undefined;
              return (
                <div
                  key={item.id}
                  className="rounded-xl p-2 transition-colors hover:bg-field/60"
                >
                  <div className="flex items-center gap-2.5">
                    <ProductThumb src={item.main_image ? uploadedDisplayUrl(item.main_image) : null} />
                    <span className="min-w-0 flex-1 truncate text-right text-sm text-ink">
                      {item.title}
                    </span>
                    {!loadingDetails && variations.length === 0 && (
                      <button
                        type="button"
                        onClick={() => toggle(item, null)}
                        aria-label="انتخاب محصول"
                        className={`flex size-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                          isPicked(item.id, null)
                            ? "border-brand bg-brand text-white"
                            : "border-border-subtle text-ink-muted hover:border-brand hover:text-brand"
                        }`}
                      >
                        {isPicked(item.id, null) ? check : "+"}
                      </button>
                    )}
                  </div>
                  {loadingDetails ? (
                    <p className="ps-[3.1rem] pt-1 text-[11px] text-ink-muted">
                      در حال دریافت تنوع‌ها...
                    </p>
                  ) : variations.length > 0 ? (
                    <div className="mt-1.5 flex flex-wrap gap-1.5 ps-[3.1rem]">
                      {variations.map((variation) => {
                        const picked = isPicked(item.id, variation.id);
                        return (
                          <button
                            key={variation.id}
                            type="button"
                            onClick={() => toggle(item, variation)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] transition-colors ${
                              picked
                                ? "border-brand bg-brand text-white"
                                : "border-border-subtle text-ink-secondary hover:border-brand hover:text-brand"
                            }`}
                          >
                            {picked && check}
                            {variationLabel(variation)}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      )}

      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((item) => (
            <span
              key={`${item.productId}:${item.variationId ?? ""}`}
              className="inline-flex max-w-full items-center gap-2 rounded-xl border border-border-subtle bg-field/60 py-1 pe-1 ps-2 text-xs text-ink"
            >
              <ProductThumb
                src={item.image ? uploadedDisplayUrl(item.image) : null}
                className="size-6 rounded-md"
              />
              <span className="min-w-0 truncate">
                {item.name}
                {item.variationLabel ? ` — ${item.variationLabel}` : ""}
              </span>
              <button
                type="button"
                aria-label="حذف"
                onClick={() =>
                  onChange(
                    value.filter(
                      (selected) =>
                        !(
                          selected.productId === item.productId &&
                          selected.variationId === item.variationId
                        ),
                    ),
                  )
                }
                className="flex size-5 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-white hover:text-danger"
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
