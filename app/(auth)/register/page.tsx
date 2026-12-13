"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthSheet, Field, PrimaryButton, GhostButton, OtpInput, Countdown, TermsNote, GoogleIcon } from "@/components/auth/AuthKit";
import { authApi } from "@/lib/api/auth";
import { markAuthed, toApiError } from "@/lib/api/client";
import { getQueryClient } from "@/lib/query/client";
import { usePasskey } from "@/features/auth/passkey/usePasskey";
import { LOADER_RING_CLASS } from "@/lib/loading-indicator";
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";

type Step = "method" | "details" | "otp";

/**
 * Registration per Figma frames:
 * login-with-mobile (tab email) → Register-with-email → (کد تایید)
 * Register-with-mobile: نام + خانوادگی + موبایل + OTP + رمز/تکرار + ثبت نام
 *
 * ورود از /login با شمارهٔ ناشناس: بک‌اند is_new:true برمی‌گرداند، OTP همان لحظه ارسال شده،
 * صفحه با ?mode=details + sessionStorage باز می‌شود تا کاربر فقط نام/نام‌خانوادگی و کد را بدهد.
 */
function RegisterPageInner() {
  const router = useRouter();
  const params = useSearchParams();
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

  // حالت «ادامهٔ ثبت‌نام از صفحه ورود» (موبایل: OTP ارسال‌شده | ایمیل: مشخصات+رمز)
  const [pendingReg, setPendingReg] = useState<{ phone: string; token: string } | null>(null);
  const fromLogin = params.get("mode") === "details";
  /* eslint-disable react-hooks/set-state-in-effect -- مقداردهی اولیه فقط بعد از mount از sessionStorage/URL ممکن است؛ خواندن در رندر SSR/hydration را می‌شکند */
  useEffect(() => {
    if (!fromLogin) return;
    // ورود با ایمیل تازه‌است (از /login): مشخصات + رمز → «ثبت نام» OTP می‌فرستد
    const em = params.get("email");
    if (params.get("tab") === "email" && em && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
      setTab("email");
      setEmail(em);
      setStep("details");
      return;
    }
    try {
      const raw = sessionStorage.getItem("city_pending_registration");
      if (!raw) return;
      const p = JSON.parse(raw) as { phone?: string; token?: string };
      if (p?.phone && p?.token) {
        setPhone(p.phone);
        setOtpToken(p.token);
        setPendingReg({ phone: p.phone, token: p.token });
        setStep("details");
      }
    } catch {
      /* payload خراب → حالت عادی */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const done = () => {
    markAuthed();
    // کش پروفایل/سفارش کاربر قبلی نباید به کاربر تازه‌وارد نشت کند
    getQueryClient().clear();
    sessionStorage.removeItem("city_pending_registration");
    // مقصد بعد از ثبت‌نام: ?redirect= از صفحه ورود (فقط مسیر داخلی)
    const red = params.get("redirect");
    const target = red && red.startsWith("/") && !red.startsWith("//") ? red : "/";
    router.push(target);
  };

  const sendOtp = async () => {
    if (tab === "mobile" && !isValidIranMobile(phone)) {
      setError("شماره موبایل معتبر نیست");
      return;
    }
    if (!name.trim() || !family.trim()) {
      setError("لطفا نام و نام خانوادگی خود را وارد کنید");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // real API: login-mobile / register-email → returns { token } for verify step
      const res = tab === "mobile"
        ? await authApi.loginWithMobile(normalizeIranMobile(phone))
        : await authApi.registerOrResetWithEmail({
            email,
            password,
            password_confirmation: password2,
            first_name: name.trim(),
            last_name: family.trim(),
          });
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
      // real API: هر دو تب = verify-otp با { token, code } (توکن از مرحله ۱)
      // در حالت ثبت‌نام، نام و نام خانوادگی هم ذخیره می‌شوند (بک‌اند verifyOtp)
      await authApi.verifyOtp({
        token: otpToken,
        code: otp,
        first_name: name.trim() || undefined,
        last_name: family.trim() || undefined,
      });
      done();
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSheet
      title="شهر ساختمانی"
      onBack={step !== "method" && !fromLogin ? () => setStep("method") : undefined}
      onClose={() => (fromLogin ? router.push("/login") : router.push("/"))}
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

          <PrimaryButton
            onClick={() => {
              if (tab === "mobile" && !isValidIranMobile(phone)) {
                setError("شماره موبایل معتبر نیست");
                return;
              }
              setStep("details");
            }}
            disabled={tab === "mobile" ? !phone : !email}
          >
            ادامه
          </PrimaryButton>

          <GhostButton>
            <GoogleIcon />
            ادامه با حساب گوگل
          </GhostButton>

          {passkey.supported && (
            <GhostButton onClick={() => passkey.register({ phone: tab === "mobile" ? phone : undefined, email: tab === "email" ? email : undefined, name }).then(() => done())} loading={passkey.isRegistering}>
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
                {!pendingReg && (
                  <button onClick={() => setStep("method")} className="text-success" aria-label="ویرایش">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17 3l4 4L8 20l-5 1 1-5L17 3z" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* ایمیل از صفحه ورود آمده — قابل ویرایش نیست (مثل ردیف شماره موبایل) */}
              {fromLogin ? (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-ink-secondary">ایمیل :</span>
                  <span dir="ltr" className="text-lg text-ink">{email}</span>
                </div>
              ) : (
                <Field label="ایمیل" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />
              )}
              <Field label="رمز عبور" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} />
              <Field label="تکرار رمز عبور" type="password" dir="ltr" value={password2} onChange={(e) => setPassword2(e.target.value)} />
            </>
          )}

          {error && <p className="text-sm text-danger">{error}</p>}

          {pendingReg ? (
            <>
              {/* ادامهٔ ثبت‌نام از صفحه ورود: کد همین حالا ارسال شده — نام/خانوادگی + کد در همین صفحه */}
              <OtpInput value={otp} onChange={setOtp} />
              <Countdown seconds={119} prefix="تا ارسال مجدد کد" />
              <PrimaryButton
                onClick={submit}
                loading={busy}
                disabled={otp.length < 4 || !name.trim() || !family.trim()}
              >
                ثبت نام
              </PrimaryButton>
            </>
          ) : (
            /* دریافت کد تایید (ایمیل) یا ارسال OTP */
            <PrimaryButton onClick={sendOtp} loading={busy} disabled={tab === "email" && !password}>
              {tab === "mobile" ? "ارسال کد فعال سازی" : "ثبت نام"}
            </PrimaryButton>
          )}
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

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <span className={`size-6 border-2 ${LOADER_RING_CLASS}`} />
        </div>
      }
    >
      <RegisterPageInner />
    </Suspense>
  );
}
