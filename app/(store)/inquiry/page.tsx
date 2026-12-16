"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthSheet, Field, PrimaryButton } from "@/components/auth/AuthKit";
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";
import { ProductPicker, type PickedProduct } from "@/components/molecules/shop/ProductPicker";

/**
 * استعلام قیمت per UX doc (lines 150-168):
 * فرم برای کالاهایی که در سایت نیست — مشخصات + مقدار → پاسخ تلفنی/پیامکی.
 * First field: عمده/خورده (per doc line 348 — همه فرم‌ها با این شروع می‌شوند).
 */
export default function InquiryPage() {
  const router = useRouter();
  const [saleType, setSaleType] = useState<"عمده" | "خورده">("عمده");
  const [product, setProduct] = useState("");
  /** محصولات (و تنوع‌های) انتخاب‌شده از کاتالوگ سایت — چندتایی */
  const [picked, setPicked] = useState<PickedProduct[]>([]);
  const [spec, setSpec] = useState("");
  const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("کیسه ۵۰ کیلویی");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  /** همه انتخاب‌های کاتالوگ + متن آزاد، به‌شکل نام‌های خوانا برای ستون محصول */
  const productLabel = [
    product.trim(),
    ...picked.map((item) =>
      item.variationLabel ? `${item.name} (${item.variationLabel})` : item.name,
    ),
  ]
    .filter(Boolean)
    .join("، ");

  const submit = async () => {
    if (!productLabel || !isValidIranMobile(phone)) {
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
          sale_type: saleType, product: productLabel, spec: spec || undefined,
          qty: qty || undefined, unit, name, phone: normalizeIranMobile(phone),
          // انتخاب‌های کاتالوگ: شناسه‌ها برای تطبیق دقیق در پنل ادمین
          items: picked.map((item) => ({
            product_id: item.productId,
            variation_id: item.variationId ?? undefined,
            name: item.name,
            variation_label: item.variationLabel ?? undefined,
          })),
          // سازگاری با نمایش قبلی: اولین انتخاب در ستون‌های تک‌مقداری
          product_id: picked[0]?.productId,
          variation_id: picked[0]?.variationId ?? undefined,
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

          <ProductPicker
            label="نام کالا"
            placeholder="مثلاً سیمان پوزولانی تیپ ۲"
            text={product}
            onTextChange={setProduct}
            value={picked}
            onChange={setPicked}
          />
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
