"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { api } from "@/lib/api/client";
import { AuthSheet, Field } from "@/components/auth/AuthKit";
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";

/**
 * new-reciver per Figma: تحویل‌گیرنده modal —
 * نام و نام خانوادگی + شماره همراه + ذخیره (سبز) / انصراف (خاکستری)
 */
export default function NewReceiverPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneTwo, setPhoneTwo] = useState("");
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!name.trim() || !isValidIranMobile(phone)) {
      setError("نام و شماره همراه معتبر وارد کنید");
      return;
    }
    if (phoneTwo && !/^0[1-9]\d{9}$/.test(phoneTwo) && !isValidIranMobile(phoneTwo)) {
      setError("شماره تماس دوم معتبر نیست");
      return;
    }
    try {
      await api.post("/user/addresses", {
        title: name.trim(),
        transferee_name: name.trim(),
        transferee_mobile: normalizeIranMobile(phone),
        transferee_phone_two: phoneTwo || undefined,
      });
      router.back();
    } catch (e) {
      setError(e instanceof AxiosError ? (e.response?.data?.message as string ?? "خطا در ذخیره — دوباره تلاش کنید") : "خطا در ذخیره — دوباره تلاش کنید");
    }
  };

  return (
    <AuthSheet title="تحویل گیرنده" onClose={() => router.back()}>
      <div className="space-y-4 py-4">
        <Field
          label="نام و نام خانوادگی"
          placeholder="مجتبی افتخاری"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Field
          label="شماره همراه"
          placeholder="09171234567"
          inputMode="numeric"
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <Field
          label="شماره تماس دوم (پیشنهاد می‌شود)"
          placeholder="09171234567"
          inputMode="numeric"
          dir="ltr"
          value={phoneTwo}
          onChange={(e) => setPhoneTwo(e.target.value)}
        />

        {error && <p className="text-center text-sm text-danger">{error}</p>}

        <div className="flex items-center justify-between gap-4">
          <button
            onClick={save}
            className="h-14 flex-1 rounded-2xl bg-success text-lg font-bold text-white transition-opacity hover:opacity-90"
          >
            ذخیره
          </button>
          <button
            onClick={() => router.back()}
            className="h-14 flex-1 rounded-2xl bg-ink-faint text-lg font-bold text-white transition-opacity hover:opacity-90"
          >
            انصراف
          </button>
        </div>
      </div>
    </AuthSheet>
  );
}
