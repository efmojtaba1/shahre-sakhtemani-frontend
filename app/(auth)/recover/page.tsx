"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { AuthSheet, Field, PrimaryButton, OtpInput } from "@/components/auth/AuthKit";
import { authApi } from "@/lib/api/auth";
import { toApiError } from "@/lib/api/client";

type Step = "email" | "code";

/** فراموشی رمز: ایمیل → کد ۴ رقمی + رمز جدید → POST /auth/reset-password → هدایت به /login */
export default function RecoverPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otpToken, setOtpToken] = useState(""); // توکن ۶۴ کاراکتری پاسخ forgot-password — reset-password بدون آن 422 می‌دهد
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const sendCode = async () => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const res = await authApi.forgotPassword(email);
      setOtpToken((res as { token?: string }).token ?? "");
      setInfo(res.message ?? "کد تایید به ایمیل شما ارسال شد. لطفاً صندوق ورودی را بررسی کنید.");
      setStep("code");
    } catch (e) {
      // حساب تأییدنشده: بک‌اند 403 می‌دهد ولی کد فعال‌سازی را هم ارسال و token برمی‌گرداند
      // → همین‌جا در flow بازیابی ادامه می‌دهیم (با ثبت رمز جدید، حساب فعال می‌شود)
      const ax = e as AxiosError<{ message?: string; token?: string }>;
      if (ax.response?.status === 403 && ax.response.data?.token) {
        setOtpToken(ax.response.data.token);
        setInfo(
          ax.response.data.message ??
            "حساب شما هنوز تایید نشده بود؛ کد فعال‌سازی به ایمیل شما ارسال شد."
        );
        setStep("code");
        return;
      }
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (password !== password2) {
      setError("رمز عبور و تکرار آن یکسان نیستند");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await authApi.resetPassword({
        email,
        token: otpToken,
        code,
        password,
        password_confirmation: password2,
      });
      // بک‌اند پیام موفقیت می‌دهد و کاربر باید با رمز جدید وارد شود
      router.push("/login");
      void res;
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSheet title="شهر ساختمانی" onBack={step !== "email" ? () => setStep("email") : undefined} onClose={() => router.push("/login")}>
      {step === "email" ? (
        <div className="space-y-4 py-6">
          <p className="text-center text-lg font-medium leading-9 text-brand">
            برای تغییر رمز عبور، ایمیل با آن ثبت نام
            <br />
            کرده اید را وارد کنید.
          </p>

          <Field
            label="ایمیل"
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          {error && <p className="text-center text-sm text-danger">{error}</p>}

          <PrimaryButton onClick={sendCode} loading={busy} disabled={!email}>
            دریافت کد تاییید
          </PrimaryButton>
        </div>
      ) : (
        <div className="space-y-4 py-6">
          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-secondary">کد تایید :</span>
            <div className="flex items-center gap-2">
              <span className="num text-lg text-ink" dir="ltr">{email}</span>
              <button onClick={() => setStep("email")} className="text-success" aria-label="ویرایش">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 3l4 4L8 20l-5 1 1-5L17 3z" />
                </svg>
              </button>
            </div>
          </div>

          {info && <p className="text-center text-sm text-success">{info}</p>}

          <OtpInput value={code} onChange={setCode} />

          <Field label="رمز عبور جدید" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Field label="تکرار رمز عبور جدید" type="password" dir="ltr" value={password2} onChange={(e) => setPassword2(e.target.value)} />

          {error && <p className="text-center text-sm text-danger">{error}</p>}

          <PrimaryButton onClick={submit} loading={busy} disabled={code.length < 4 || !password}>
            ثبت رمز جدید
          </PrimaryButton>
        </div>
      )}
    </AuthSheet>
  );
}
