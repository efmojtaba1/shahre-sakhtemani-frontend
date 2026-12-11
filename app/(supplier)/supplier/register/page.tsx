"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { api } from "@/lib/api/client";
import { useImageUpload } from "@/lib/upload/prepare-image";
import { Field, PrimaryButton } from "@/components/auth/AuthKit";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";

/**
 * درخواست همکاری فروشندگان — ریدیزاین یکپارچه با هدر سایت.
 * منطق قبلی حفظ شد: دو مرحله + آپلود مدارک فشرده‌شده + POST /user/supplier-request.
 */

const BENEFITS = [
  { icon: "📈", title: "فروش بدون دغدغه", text: "مشتریان ما خریدار محصولات شما هستند" },
  { icon: "💰", title: "تسویه منظم", text: "تسویه‌های شفاف و به‌موقع" },
  { icon: "🏪", title: "ویترین آنلاین", text: "محصولات شما در فروشگاه شهر ساختمانی" },
];

export default function SupplierRegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [shopName, setShopName] = useState("");
  const [brand, setBrand] = useState("");
  const [city, setCity] = useState("تهران");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [nationalId, setNationalId] = useState("");
  const docUpload = useImageUpload();
  const docFile = docUpload.file;

  const submit = async () => {
    if (!shopName.trim() || !isValidIranMobile(phone) || !/^\d{10}$/.test(nationalId) || address.trim().length < 15 || !docFile) {
      setError("نام فروشگاه، موبایل، کد ملی ۱۰ رقمی، آدرس (حداقل ۱۵ حرف) و مدارک الزامی است");
      return;
    }
    try {
      const fd = new FormData();
      fd.append("national_id", nationalId);
      fd.append("business_phone", normalizeIranMobile(phone));
      fd.append("address", address);
      fd.append("fa[shop_name]", shopName);
      if (docFile) fd.append("document_file", docFile);
      await api.post("/user/supplier-request", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setDone(true);
    } catch (e) {
      const msg = e instanceof AxiosError ? (e.response?.data?.message ?? e.response?.data?.error ?? "خطا در ثبت درخواست — دوباره تلاش کنید") : "خطا در ثبت درخواست — دوباره تلاش کنید";
      setError(String(msg));
    }
  };

  return (
    <main className="min-h-dvh bg-surface-muted">
      <SiteHeader />

      {/* هرو */}
      <section className="bg-gradient-to-b from-header-from to-header-to px-5 pb-16 pt-10 text-center text-white">
        <p className="mb-2 text-sm font-medium text-white/70">درخواست همکاری</p>
        <h1 className="mx-auto max-w-2xl font-display text-3xl md:text-4xl">
          فروشنده شهر ساختمانی شوید
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/80">
          محصولات کارخانه یا فروشگاه خود را به هزاران پیمان‌کار و استادکار برسانید —
          ثبت‌نام ساده، پشتیبانی کامل و تسویه شفاف.
        </p>
      </section>

      {/* مزیت‌ها */}
      <section className="mx-auto -mt-10 max-w-[1100px] px-5">
        <div className="grid gap-4 sm:grid-cols-3">
          {BENEFITS.map((b) => (
            <div key={b.title} className="rounded-2xl bg-white p-5 text-center shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
              <span className="text-3xl">{b.icon}</span>
              <p className="mt-2 font-bold text-ink">{b.title}</p>
              <p className="mt-1 text-xs text-ink-secondary">{b.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* فرم */}
      <section className="mx-auto max-w-[760px] px-5 py-10">
        <div className="rounded-3xl bg-white p-6 shadow-[0_2px_14px_rgba(48,48,66,0.06)] md:p-8">
          {done ? (
            <div className="space-y-4 py-8 text-center">
              <span className="text-5xl">🎉</span>
              <p className="text-lg font-bold text-ink">درخواست شما ثبت شد!</p>
              <p className="mx-auto max-w-md text-sm leading-6 text-ink-secondary">
                کارشناسان شهر ساختمانی حداکثر تا ۲۴ ساعت آینده بررسی و نتیجه را اطلاع می‌دهند.
              </p>
              <PrimaryButton onClick={() => router.push("/")} className="h-12 w-full">
                بازگشت به فروشگاه
              </PrimaryButton>
            </div>
          ) : (
            <>
              {/* نشانگر مرحله */}
              <div className="mb-6 flex items-center justify-center gap-3">
                {[1, 2].map((n) => (
                  <div key={n} className="flex items-center gap-3">
                    <span
                      className={`badge-center flex size-8 items-center justify-center rounded-full text-xs font-bold ${
                        step >= n ? "bg-brand text-white" : "bg-field text-ink-secondary"
                      }`}
                    >
                      {n}
                    </span>
                    {n === 1 && <span aria-hidden className="h-px w-10 bg-border-subtle" />}
                  </div>
                ))}
              </div>

              <h2 className="mb-4 text-center text-lg font-bold text-ink">
                {step === 1 ? "اطلاعات کسب‌وکار" : "اطلاعات تماس و مدارک"}
              </h2>

              {step === 1 ? (
                <div className="space-y-4">
                  <Field label="نام فروشگاه / شرکت" value={shopName} onChange={(e) => setShopName(e.target.value)} />
                  <Field label="برند" placeholder="مثلاً سیمان تهران" value={brand} onChange={(e) => setBrand(e.target.value)} />
                  <div>
                    <label className="mb-2 block text-right text-sm text-ink-secondary">استان / شهر :</label>
                    <select value={city} onChange={(e) => setCity(e.target.value)} className="h-12 w-full rounded-2xl bg-field px-4 text-sm text-ink outline-none">
                      {["تهران", "بوشهر", "فارس", "اصفهان", "خوزستان"].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  {error && <p className="text-sm text-danger">{error}</p>}
                  <PrimaryButton onClick={() => setStep(2)} className="h-12 w-full">
                    مرحله بعد
                  </PrimaryButton>
                </div>
              ) : (
                <div className="space-y-4">
                  <Field label="شماره همراه" dir="ltr" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  <Field label="کد ملی" dir="ltr" inputMode="numeric" maxLength={10} value={nationalId} onChange={(e) => setNationalId(e.target.value)} />
                  <Field label="آدرس دقیق" value={address} onChange={(e) => setAddress(e.target.value)} />
                  <div>
                    <label className="mb-2 block text-right text-sm text-ink-secondary">مدارک (مجوز کسب / کارت بازرگانی) :</label>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf,.webp"
                      onChange={(e) => docUpload.pick(e.target.files?.[0] ?? null)}
                      className="h-12 w-full rounded-2xl bg-field px-4 py-3 text-sm text-ink-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
                    />
                    {docFile && (
                      <p className="mt-2 text-xs text-ink-secondary">
                        فایل انتخاب‌شده: {docFile.name}
                        {docUpload.busy && " — در حال آماده‌سازی..."}
                      </p>
                    )}
                  </div>
                  {error && <p className="text-sm text-danger">{error}</p>}
                  <div className="flex gap-3 pt-1">
                    <button onClick={() => setStep(1)} className="h-12 flex-1 rounded-2xl bg-field text-sm font-bold text-ink-secondary">
                      مرحله قبل
                    </button>
                    <PrimaryButton onClick={submit} className="h-12 flex-1">
                      ثبت درخواست
                    </PrimaryButton>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
