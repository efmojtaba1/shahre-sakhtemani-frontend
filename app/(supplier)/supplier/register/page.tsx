"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { api } from "@/lib/api/client";
import { useImageUpload } from "@/lib/upload/prepare-image";
import { AuthSheet, Field, PrimaryButton } from "@/components/auth/AuthKit";

/**
 * Suplier-Registration per Figma: multi-step supplier request form —
 * اطلاعات کسب‌وکار + مدارک → ثبت درخواست (POST /supplier/request).
 */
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
    if (!shopName.trim() || !/^09\d{9}$/.test(phone) || !/^\d{10}$/.test(nationalId) || address.trim().length < 15 || !docFile) {
      setError("نام فروشگاه، موبایل، کد ملی ۱۰ رقمی، آدرس (حداقل ۱۵ حرف) و مدارک الزامی است");
      return;
    }
    try {
      const fd = new FormData();
      fd.append("national_id", nationalId);
      fd.append("business_phone", phone);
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
    <AuthSheet title="ثبت‌نام فروشنده" onClose={() => router.push("/")}>
      {done ? (
        <div className="space-y-4 py-8 text-center">
          <span className="text-5xl">🎉</span>
          <p className="text-lg font-bold text-ink">درخواست شما ثبت شد!</p>
          <p className="text-sm leading-6 text-ink-secondary">
            کارشناسان شهر ساختمانی حداکثر تا ۲۴ ساعت آینده بررسی و نتیجه را اطلاع می‌دهند.
          </p>
          <PrimaryButton onClick={() => router.push("/")} className="h-12 w-full">
            بازگشت به فروشگاه
          </PrimaryButton>
        </div>
      ) : step === 1 ? (
        <div className="space-y-3">
          <Field label="نام فروشگاه / شرکت" value={shopName} onChange={(e) => setShopName(e.target.value)} />
          <Field label="برند" placeholder="مثلاً سیمان تهران" value={brand} onChange={(e) => setBrand(e.target.value)} />
          <div>
            <label className="mb-2 block text-right text-sm text-ink-secondary">استان / شهر :</label>
            <select value={city} onChange={(e) => setCity(e.target.value)} className="h-12 w-full rounded-2xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-4 text-sm text-ink outline-none">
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
        <div className="space-y-3">
          <Field label="شماره همراه" dir="ltr" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Field label="کد ملی" dir="ltr" inputMode="numeric" maxLength={10} value={nationalId} onChange={(e) => setNationalId(e.target.value)} />
          <Field label="آدرس دقیق" value={address} onChange={(e) => setAddress(e.target.value)} />
          <div>
            <label className="mb-2 block text-right text-sm text-ink-secondary">مدارک (مجوز کسب / کارت بازرگانی) :</label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.pdf,.webp"
              onChange={(e) => docUpload.pick(e.target.files?.[0] ?? null)}
              className="h-12 w-full rounded-2xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-4 py-3 text-sm text-ink-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
            />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button onClick={() => setStep(1)} className="h-12 flex-1 rounded-2xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 text-sm font-bold text-ink-secondary">
              مرحله قبل
            </button>
            <PrimaryButton onClick={submit} className="h-12 flex-1">
              ثبت درخواست
            </PrimaryButton>
          </div>
        </div>
      )}
    </AuthSheet>
  );
}
