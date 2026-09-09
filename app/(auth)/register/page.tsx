"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthSheet, Field, PrimaryButton, GhostButton, OtpInput, Countdown, TermsNote, GoogleIcon } from "@/components/auth/AuthKit";
import { authApi } from "@/lib/api/auth";
import { setToken, toApiError } from "@/lib/api/client";
import { usePasskey } from "@/features/auth/passkey/usePasskey";

type Step = "method" | "details" | "otp";

/**
 * Registration per Figma frames:
 * login-with-mobile (tab email) → Register-with-email → (کد تایید)
 * Register-with-mobile: نام + خانوادگی + موبایل + OTP + رمز/تکرار + ثبت نام
 */
export default function RegisterPage() {
  const router = useRouter();
  const passkey = usePasskey();
  const [tab, setTab] = useState<"mobile" | "email">("mobile");
  const [step, setStep] = useState<Step>("method");

  const [name, setName] = useState("");
  const [family, setFamily] = useState("");
  const [phone, setPhone] = useState("");
  const [otpToken, setOtpToken] = useState(""); // token از login-mobile/register-email — برای verify-otp لازم است
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const done = (token: string) => {
    setToken(token);
    router.push("/");
  };

  const sendOtp = async () => {
    setBusy(true);
    setError(null);
    try {
      // real API: login-mobile / register-email → returns { token } for verify step
      const res = tab === "mobile"
        ? await authApi.loginWithMobile(phone)
        : await authApi.registerOrResetWithEmail({ email });
      setOtpToken(res.token ?? "");
      setStep("otp");
    } catch (e) {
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
      // real API: mobile signup == verify-otp (backend wants { token, code })
      const res =
        tab === "mobile"
          ? await authApi.verifyOtp({ token: otpToken, code: otp })
          : await authApi.registerOrResetWithEmail({ email, password });
      done(res.token ?? res.access_token ?? "");
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSheet
      title="شهر ساختمانی"
      onBack={step !== "method" ? () => setStep("method") : undefined}
      onClose={() => router.push("/")}
    >
      {step === "method" && (
        <div className="space-y-3">
          {/* تب روش ثبت‌نام */}
          <div className="flex rounded-2xl bg-field p-1">
            <button
              onClick={() => setTab("mobile")}
              className={`h-12 flex-1 rounded-xl text-base font-bold transition-all ${
                tab === "mobile" ? "bg-white text-brand shadow" : "text-ink-secondary"
              }`}
            >
              شماره همراه
            </button>
            <button
              onClick={() => setTab("email")}
              className={`h-12 flex-1 rounded-xl text-base font-bold transition-all ${
                tab === "email" ? "bg-white text-brand shadow" : "text-ink-secondary"
              }`}
            >
              ایمیل و رمزعبور
            </button>
          </div>

          {tab === "mobile" ? (
            <Field
              label="شماره موبایل"
              placeholder="09171234567"
              inputMode="numeric"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          ) : (
            <Field
              label="ایمیل"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}

          {error && <p className="text-sm text-danger">{error}</p>}

          <PrimaryButton onClick={() => setStep("details")} disabled={tab === "mobile" ? !phone : !email}>
            ادامه
          </PrimaryButton>

          <GhostButton>
            <GoogleIcon />
            ادامه با حساب گوگل
          </GhostButton>

          {passkey.supported && (
            <GhostButton onClick={() => passkey.register({ phone: tab === "mobile" ? phone : undefined, email: tab === "email" ? email : undefined, name }).then((r) => done(r.access_token ?? r.token ?? ""))} loading={passkey.isRegistering}>
              🔑 ثبت‌نام با کلید عبور
            </GhostButton>
          )}

          <TermsNote />
        </div>
      )}

      {/* Register-with-mobile: مشخصات + رمز */}
      {step === "details" && (
        <div className="space-y-3">
          <Field label="نام" value={name} onChange={(e) => setName(e.target.value)} />
          <Field label="نام خانوادگی" value={family} onChange={(e) => setFamily(e.target.value)} />

          {tab === "mobile" ? (
            <div className="flex items-center justify-between">
              <span className="text-sm text-ink-secondary">کد تایید :</span>
              <div className="flex items-center gap-2">
                <span className="num text-lg text-ink">{phone}</span>
                <button onClick={() => setStep("method")} className="text-success" aria-label="ویرایش">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17 3l4 4L8 20l-5 1 1-5L17 3z" />
                  </svg>
                </button>
              </div>
            </div>
          ) : (
            <>
              <Field label="رمز عبور" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} />
              <Field label="تکرار رمز عبور" type="password" dir="ltr" value={password2} onChange={(e) => setPassword2(e.target.value)} />
            </>
          )}

          {error && <p className="text-sm text-danger">{error}</p>}

          {/* دریافت کد تایید (ایمیل) یا ارسال OTP */}
          <button className="h-12 w-full rounded-2xl bg-field text-lg text-ink-secondary">
            دریافت کد تایید
          </button>
          <PrimaryButton onClick={sendOtp} loading={busy}>
            {tab === "mobile" ? "ارسال کد فعال سازی" : "ثبت نام"}
          </PrimaryButton>
        </div>
      )}

      {/* کد تایید */}
      {step === "otp" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-secondary">کد تایید :</span>
            <div className="flex items-center gap-2">
              <span className="num text-lg text-ink">{tab === "mobile" ? phone : email}</span>
              <button onClick={() => setStep("method")} className="text-success" aria-label="ویرایش">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 3l4 4L8 20l-5 1 1-5L17 3z" />
                </svg>
              </button>
            </div>
          </div>

          {tab === "mobile" && (
            <>
              <Field label="رمز عبور" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} />
              <Field label="تکرار رمز عبور" type="password" dir="ltr" value={password2} onChange={(e) => setPassword2(e.target.value)} />
            </>
          )}

          <OtpInput value={otp} onChange={setOtp} />

          <div className="flex items-center justify-between rounded-2xl bg-field px-5 py-4">
            <Countdown seconds={119} prefix="" />
            <span className="text-ink-secondary">دریافت کد تایید</span>
          </div>

          {error && <p className="text-center text-sm text-danger">{error}</p>}

          <PrimaryButton onClick={submit} loading={busy} disabled={otp.length < 4}>
            ثبت نام
          </PrimaryButton>
        </div>
      )}
    </AuthSheet>
  );
}
