"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field, PrimaryButton } from "@/components/auth/AuthKit";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ProductPicker, type PickedProduct } from "@/components/molecules/shop/ProductPicker";

/**
 * صادرات — ریدیزاین یکپارچه با هدر گرادیان سایت:
 * هرو + مزیت‌ها + فرم درخواست (منطق قبلی حفظ شد: POST /exports).
 */

const ADVANTAGES = [
  { icon: "🏭", title: "کارخانه‌های طرف قرارداد", text: "صدور فاکتور صادراتی رسمی" },
  { icon: "📦", title: "بارگیری کنتینری", text: "هماهنگی کانتینر و ترانزیت" },
  { icon: "🛃", title: "ترخیص گمرکی", text: "همراهی در اسناد و مراحل گمرک" },
];

export default function ExportPage() {
  const router = useRouter();
  const [saleType, setSaleType] = useState<"عمده" | "خورده">("عمده");
  const [product, setProduct] = useState("");
  /** محصولات (و تنوع‌های) انتخاب‌شده از کاتالوگ سایت — چندتایی */
  const [picked, setPicked] = useState<PickedProduct[]>([]);
  const [qty, setQty] = useState("");
  const [country, setCountry] = useState("عراق");
  const [port, setPort] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [desc, setDesc] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  /** متن آزاد + انتخاب‌های کاتالوگ، به‌شکل نام‌های خوانا برای ستون محصول */
  const productLabel = [
    product.trim(),
    ...picked.map((item) =>
      item.variationLabel ? `${item.name} (${item.variationLabel})` : item.name,
    ),
  ]
    .filter(Boolean)
    .join("، ");

  const submit = async () => {
    if (!productLabel || !phone.trim()) {
      setError("نام کالا و شماره تماس الزامی است");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
      const res = await fetch(`${apiBase}/exports`, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8", Accept: "application/json" },
        body: JSON.stringify({
          sale_type: saleType, product: productLabel, tonnage: qty || undefined,
          country, customs_port: port || undefined, company: company || undefined,
          phone, description: desc || undefined,
          // انتخاب‌های کاتالوگ با شناسه محصول/تنوع
          items: picked.map((item) => ({
            product_id: item.productId,
            variation_id: item.variationId ?? undefined,
            name: item.name,
            variation_label: item.variationLabel ?? undefined,
          })),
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
    <main className="min-h-dvh bg-surface-muted">
      <SiteHeader />

      {/* هرو */}
      <section className="bg-gradient-to-b from-header-from to-header-to px-5 pb-16 pt-10 text-center text-white">
        <p className="mb-2 text-sm font-medium text-white/70">صادرات</p>
        <h1 className="mx-auto max-w-2xl font-display text-3xl md:text-4xl">
          مصالح ساختمانی ایران، به بازارهای همسایه
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/80">
          عراق، افغانستان، امارات و... — درخواست صادرات خود را ثبت کنید؛ کارشناسان ما
          هماهنگی کنتینر، ترانزیت و اسناد گمرکی را انجام می‌دهند.
        </p>
      </section>

      {/* مزیت‌ها */}
      <section className="mx-auto -mt-10 max-w-[1100px] px-5">
        <div className="grid gap-4 sm:grid-cols-3">
          {ADVANTAGES.map((a) => (
            <div key={a.title} className="rounded-2xl bg-white p-5 text-center shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
              <span className="text-3xl">{a.icon}</span>
              <p className="mt-2 font-bold text-ink">{a.title}</p>
              <p className="mt-1 text-xs text-ink-secondary">{a.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* فرم */}
      <section className="mx-auto max-w-[760px] px-5 py-10">
        <div className="rounded-3xl bg-white p-6 shadow-[0_2px_14px_rgba(48,48,66,0.06)] md:p-8">
          {done ? (
            <div className="space-y-4 py-8 text-center">
              <span className="text-5xl">🚢</span>
              <p className="text-lg font-bold text-ink">درخواست صادرات ثبت شد</p>
              <p className="mx-auto max-w-md text-sm leading-6 text-ink-secondary">
                کارشناسان صادرات شهر ساختمانی جهت هماهنگی جزئیات (کنتینر، ترانزیت، اسناد گمرکی)
                با شما تماس می‌گیرند.
              </p>
              <PrimaryButton onClick={() => router.push("/")} className="h-12 w-full">
                بازگشت به فروشگاه
              </PrimaryButton>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-ink">ثبت درخواست صادرات</h2>

              {/* عمده/خورده */}
              <div className="flex rounded-2xl bg-field p-1">
                {(["عمده", "خورده"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setSaleType(t)}
                    className={`h-11 flex-1 rounded-xl text-sm font-bold transition-all ${
                      saleType === t ? "bg-white text-brand shadow" : "text-ink-secondary"
                    }`}
                  >
                    {t === "عمده" ? "صادرات عمده" : "صادرات خورده"}
                  </button>
                ))}
              </div>

              <ProductPicker
                label="کالای درخواستی"
                placeholder="سیمان پورتلند تیپ ۲ — پاکتی"
                text={product}
                onTextChange={setProduct}
                value={picked}
                onChange={setPicked}
              />
              <Field label="تناژ / مقدار" dir="ltr" inputMode="numeric" placeholder="500 (تن)" value={qty} onChange={(e) => setQty(e.target.value)} />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-right text-sm text-ink-secondary">کشور مقصد :</label>
                  <select value={country} onChange={(e) => setCountry(e.target.value)} className="h-12 w-full rounded-2xl bg-field px-4 text-sm text-ink outline-none">
                    {["عراق", "افغانستان", "امارات", "عمان", "قطر", "سایر"].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <Field label="گمرک / مرز خروج" placeholder="بصره / دوغارون..." value={port} onChange={(e) => setPort(e.target.value)} />
              </div>

              <Field label="نام شرکت / شخص حقیقی" value={company} onChange={(e) => setCompany(e.target.value)} />
              <Field label="شماره همراه / واتساپ" dir="ltr" inputMode="numeric" placeholder="00964..." value={phone} onChange={(e) => setPhone(e.target.value)} />
              <Field label="توضیحات تکمیلی" placeholder="زمان‌بندی بارگیری، زبان فاکتور..." value={desc} onChange={(e) => setDesc(e.target.value)} />

              {error && <p className="text-sm text-danger">{error}</p>}
              <PrimaryButton onClick={submit} loading={busy} className="h-12 w-full">
                ثبت درخواست صادرات
              </PrimaryButton>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
