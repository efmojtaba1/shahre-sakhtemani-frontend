"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthSheet, Field, PrimaryButton, GhostButton, OtpInput, Countdown, TermsNote, GoogleIcon } from "@/components/auth/AuthKit";
import { authApi, type AuthResult } from "@/lib/api/auth";
import { resolvePostLoginPath } from "@/lib/auth/post-login-redirect";
import { resolveClientPostLoginPath } from "@/lib/auth/post-login-redirect-client";
import { getQueryClient } from "@/lib/query/client";
import { markAuthed, toApiError } from "@/lib/api/client";
import { usePasskey } from "@/features/auth/passkey/usePasskey";
import { LOADER_RING_CLASS } from "@/lib/loading-indicator";
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";
import { useIsMobileView } from "@/hooks/use-is-mobile-view";

/** آیا کاربر خودش پردهٔ اثر انگشت را لغو کرده؟ (نشانه‌ای که webauthn.ts روی خطا می‌گذارد) */
function isUserCancelled(e: unknown): boolean {
  const seen = new Set<unknown>();
  let cur = e as { __userCancelled?: boolean; cause?: unknown } | null;
  while (cur && typeof cur === "object" && !seen.has(cur)) {
    if (cur.__userCancelled === true) return true;
    seen.add(cur);
    cur = cur.cause as typeof cur;
  }
  return false;
}

/** خطاهای خام WebAuthn/HTTP را به پیام کاربرپسند فارسی تبدیل می‌کند */
function friendlyPasskeyError(e: unknown): string {
  const raw = toApiError(e).message || "";
  if (/timed out or was not allowed|NotAllowedError/i.test(raw))
    return "ورود بیومتریک روی این دستگاه فعال نیست؛ اول با کد پیامکی وارد شو.";
  if (/security key|USB/i.test(raw))
    return "کلید عبوری روی این دستگاه پیدا نشد؛ با کد پیامکی وارد شو.";
  if (/network error|failed to fetch/i.test(raw))
    return "ارتباط با سرور برقرار نشد؛ اتصال اینترنت را بررسی و دوباره تلاش کنید.";
  if (/already registered|InvalidStateError/i.test(raw))
    return "این کلید از قبل فعال است؛ دوباره اقدام کنید.";
  return raw;
}

type Step = "method" | "otp";

/** اعتبارسنجی ایمیل — مشترک بین adjust-during-render و effect جست‌وجو */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Auth flow per Figma frames:
 * login-with-mobile → Enter-mobile-OTP (mobile login == OTP login)
 * login-with-email  → Enter-email-password
 */
/** آیکون اثر انگشت — دکمهٔ ورود بیومتریک (اصلی و ghost) */
function FingerprintIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="inline-block align-middle"
    >
      <path d="M12 11c0 3.5-.5 6-2 8.5" />
      <path d="M8.5 10.5a3.5 3.5 0 0 1 7 1c0 2.8-.4 5.5-1.6 8" />
      <path d="M5.5 9a6.5 6.5 0 0 1 13 .8" />
      <path d="M4.5 13.5c.4 2 .3 4-.5 6" />
      <path d="M19.5 13c.3 1.6.4 3.2.2 5" />
    </svg>
  );
}

function LoginPageInner() {
  const router = useRouter();
  const isMobileView = useIsMobileView();
  const passkey = usePasskey();
  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8010/api";
  const [tab, setTab] = useState<"mobile" | "email">("mobile");
  const [step, setStep] = useState<Step>("method");
  const [phone, setPhone] = useState("");
  /** شمارهٔ ذخیره‌شدهٔ همین دستگاه — مبنای ورود بیومتریک بدون تایپ شماره */
  const [savedPhone, setSavedPhone] = useState<string | null>(null);
  /** صفحهٔ اثر انگشت رد شده و فرم عادی ورود نمایش داده شود */
  const [showPhoneForm, setShowPhoneForm] = useState(false);
  const [otpToken, setOtpToken] = useState(""); // token از login-mobile — برای verify-otp لازم است
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // وضعیت حساب ایمیل: با تایپ ایمیل معتبر در پس‌زمینه بررسی می‌شود —
  // known → فیلد رمز عبور نمایش داده می‌شود | new → دکمه «ادامه» به صفحه ثبت‌نام می‌رود
  const [emailState, setEmailState] = useState<"idle" | "checking" | "known" | "new">("idle");
  // انتقال‌های همگام («idle» برای ایمیل نامعتبر، «checking» برای ایمیل معتبر) —
  // adjust-state-during-render (بجای setState همگام در effect)؛ نتیجهٔ lookup در .then همان‌جا ست می‌شود
  const [prevEmailSync, setPrevEmailSync] = useState<string | null>(null);
  const emailSyncKey = `${tab}|${email}`;
  if (emailSyncKey !== prevEmailSync) {
    setPrevEmailSync(emailSyncKey);
    if (tab === "email") {
      const em = email.trim();
      setEmailState(EMAIL_RE.test(em) ? "checking" : "idle");
    }
  }
  useEffect(() => {
    if (tab !== "email") return;
    const em = email.trim();
    if (!EMAIL_RE.test(em)) return;
    let cancelled = false;
    const t = setTimeout(() => {
      authApi
        .lookupEmail(em)
        .then((r) => !cancelled && setEmailState(r.exists ? "known" : "new"))
        .catch(() => !cancelled && setEmailState("known")); // خطا → مثل کاربر قدیمی (رمز خواسته شود)
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [email, tab]);

  // مقصد بعد از لاگین: ?redirect= یا sessionStorage (فروشگاه → /) — فقط مسیر داخلی
  const params = useSearchParams();
  const resolvePostLoginTarget = () => {
    const candidates = [
      params.get("redirect"),
      typeof window !== "undefined"
        ? sessionStorage.getItem("login_redirect")
        : null,
    ];
    for (const c of candidates) {
      if (c && c.startsWith("/") && !c.startsWith("//")) {
        return c;
      }
    }
    return "/";
  };
  const done = (res?: AuthResult) => {
    markAuthed();
    // کش پروفایل/سفارش کاربر قبلی نباید به کاربر تازه‌وارد نشت کند
    getQueryClient().clear();
    // شمارهٔ این دستگاه را برای ورود بعدی با passkey نگه دار (allowCredentials path → بدون پنجرهٔ انتخاب)
    if (typeof window !== "undefined" && phone.trim()) {
      try {
        localStorage.setItem("last_login_phone", normalizeIranMobile(phone));
      } catch {
        /* private mode */
      }
    }
    const target = resolvePostLoginTarget();
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("login_redirect");
    }
    // اگر نام/نام‌خانوادگی ناقص است، اول فرم تکمیل پروفایل (با حفظ مقصد).
    // پاسخ passkey کاربر را ندارد → تصمیم با خواندن پروفایل گرفته می‌شود.
    if (res?.user) {
      router.push(resolvePostLoginPath(res.user, { requestedRedirect: target }));
      return;
    }
    void resolveClientPostLoginPath(target).then((path) => router.push(path));
  };

  // شمارهٔ ذخیره‌شدهٔ همین دستگاه — پیش‌پر کردن فیلد تا ورود passkey بدون پنجرهٔ انتخاب باشد
  // + prefetch گزینه‌های احراز در پس‌زمینه (بدون هیچ loading) تا کلیک، مستقیم پردهٔ اثر انگشت باز کند
  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("last_login_phone");
    if (saved && isValidIranMobile(saved)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- پیش‌پر کردن شماره از localStorage فقط بعد از mount ممکن است (خواندن در رندر SSR/hydration را می‌شکند) — بخش عمدی جریان passkey
      setPhone(saved);
      setSavedPhone(saved);
    }
  }, []);
  // prefetch گزینه‌های احراز در پس‌زمینه (بدون هیچ loading) تا کلیک، مستقیم پردهٔ اثر انگشت باز کند —
  // فقط شماره کامل ۱۱ رقمی، با ۴۰۰ms دیبانس تا هر keystroke درخواست نزند
  useEffect(() => {
    if (!passkey.supported || tab !== "mobile") return;
    const p = phone.replace(/\D/g, "");
    if (!isValidIranMobile(p)) return;
    const t = setTimeout(() => passkey.prepare({ phone: p }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, tab, passkey.supported]);

  // ورود با رمز عبور (موبایل یا ایمیل)
  const loginPassword = async () => {
    setBusy(true);
    setError(null);
    try {
      // real API: POST /auth/login-email (mobile is OTP-only)
      const res = await authApi.loginWithEmail({ email, password });
      done(res);
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  // ورود با OTP — مرحله ۱: ارسال کد
  const sendOtp = async () => {
    if (!isValidIranMobile(phone)) {
      setError("شماره موبایل معتبر نیست");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // real API: POST /auth/login-mobile → sends OTP, returns { token } for verify step
      const res = await authApi.loginWithMobile(normalizeIranMobile(phone));
      // شماره در دیتابیس نبود (کاربر جدید) → صفحه ثبت‌نام باز شود با همان OTP ارسالی
      if (res.is_new) {
        sessionStorage.setItem(
          "city_pending_registration",
          JSON.stringify({ phone: normalizeIranMobile(phone), token: res.token ?? "" }),
        );
        const red = params.get("redirect");
        router.push(`/register?mode=details${red ? `&redirect=${encodeURIComponent(red)}` : ""}`);
        return;
      }
      setOtpToken(res.token ?? "");
      setStep("otp");
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  // مرحله ۲: تایید کد
  const verifyOtp = async () => {
    setBusy(true);
    setError(null);
    try {
      // real API: POST /auth/verify-otp — backend wants { token, code }
      const res = await authApi.verifyOtp({ token: otpToken, code: otp });
      done(res);
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  /**
   * حالت همراه‌بانک: فقط در ویو موبایل، وقتی شماره روی همین دستگاه ذخیره شده
   * و دستگاه passkey دارد → مستقیماً صفحهٔ ورود اثر انگشت، بدون فرم ورود.
   */
  const biometricOnly =
    isMobileView &&
    step === "method" &&
    tab === "mobile" &&
    passkey.supported === true &&
    !!savedPhone &&
    !showPhoneForm;

  // ورود با Passkey — با شماره: بک‌اند allowCredentials همان کاربر را می‌فرستد →
  // Chrome کلید همین دستگاه را مستقیم می‌شناسد و بدون پنجرهٔ «Use this passkey?» مستقیم اثر انگشت می‌آید.
  const passkeyPhone = () =>
    normalizeIranMobile(phone) || (typeof window !== "undefined" ? localStorage.getItem("last_login_phone") ?? "" : "");

  const loginPasskey = async () => {
    setError(null);
    const identityPhone = passkeyPhone();
    if (!identityPhone) {
      setError("لطفا شماره همراه خود را وارد کنید");
      return;
    }
    try {
      // درخواست conditional (autofill) باید بسته و تسویه شود، وگرنه مرورگر
      // درخواست مودال اثر انگشت را با «A request is already pending» رد می‌کند.
      await stopConditional();
      await passkey.authenticate({ phone: identityPhone });
      done();
    } catch (e) {
      // کاربر خودش پردهٔ اثر انگشت را لغو کرده — هیچ پیامی نمایش داده نشود
      if (isUserCancelled(e)) return;
      setError(friendlyPasskeyError(e) || passkey.error || "ورود بیومتریک ناموفق بود");
      // مسیر جایگزین: فرم شماره را برگردان تا ورود با کد پیامکی ممکن بماند
      if (biometricOnly) setShowPhoneForm(true);
    }
  };

  // ── Conditional UI — شنود passkey autofill در فیلد شماره (بدون پنجرهٔ انتخاب) ──
  // وقتی کاربر پیشنهاد کیبورد را تپ کند همین‌جا resolve می‌شود و مستقیم اثر انگشت می‌آید.
  // نکتهٔ مرورگر: تا وقتی این درخواست conditional باز است، هر get() مودال دیگر با
  // «OperationError: A request is already pending» رد می‌شود؛ پس قبل از ورود با دکمه
  // باید این درخواست abort و تسویه شود (stopConditional).
  const conditionalAbortRef = useRef<AbortController | null>(null);
  const conditionalPromiseRef = useRef<Promise<unknown> | null>(null);

  /** لغو درخواست conditional باز و صبر کوتاه تا تسویه‌شدن آن (مرورگر ممکن است فوری رد نکند) */
  const stopConditional = async () => {
    const controller = conditionalAbortRef.current;
    const pending = conditionalPromiseRef.current;
    if (!controller && !pending) return;
    conditionalAbortRef.current = null;
    conditionalPromiseRef.current = null;
    controller?.abort();
    if (pending) {
      await Promise.race([
        pending.catch(() => undefined),
        new Promise((resolve) => setTimeout(resolve, 300)),
      ]);
    }
  };

  useEffect(() => {
    // در صفحهٔ اختصاصی اثر انگشت هیچ فیلدی نیست که autofill را نشان دهد؛
    // درخواست conditional آنجا فقط مانع باز شدن پردهٔ مودال می‌شود.
    if (passkey.conditionalSupported !== true || biometricOnly) return;
    const controller = new AbortController();
    conditionalAbortRef.current = controller;
    const pending = passkey
      .startConditionalLogin(controller.signal)
      .then(() => {
        done();
      })
      .catch((e: unknown) => {
        const name = (e as { name?: string })?.name;
        if (name === "AbortError" || name === "NotAllowedError") return; // لغو عادی
        // خطای واقعی (مثلاً چالش منقضی/سرور) — درخواست را ببند تا دکمهٔ ورود بیومتریک آزاد شود
        controller.abort();
      });
    conditionalPromiseRef.current = pending;
    return () => {
      controller.abort();
      conditionalAbortRef.current = null;
      conditionalPromiseRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passkey.conditionalSupported, biometricOnly]);

  // صفحهٔ ورود اثر انگشت (فقط ویو موبایل) — وقتی شماره روی دستگاه ذخیره شده، فرم کامل نمایش داده نمی‌شود.
  // باز شدن خودکار پردهٔ اثر انگشت ممکن نیست: مرورگر WebAuthn را بدون لمس کاربر اجرا نمی‌کند،
  // پس همان صفحه با یک دکمهٔ بزرگ‌ نمایش داده می‌شود.
  if (biometricOnly) {
    return (
      <AuthSheet title="شهر ساختمانی" onClose={() => router.push("/")}>
        <div className="flex flex-col items-center gap-6 py-4">
          <div className="flex size-24 items-center justify-center rounded-full bg-brand/10 text-brand">
            <FingerprintIcon size={48} />
          </div>
          <div className="space-y-1 text-center">
            <p className="text-lg font-bold text-ink">ورود بیومتریک</p>
            <p className="text-sm text-ink-secondary">با اثر انگشت یا چهره وارد شوید</p>
          </div>
          {error && <p className="text-center text-sm text-danger">{error}</p>}
          <PrimaryButton
            onClick={loginPasskey}
            disabled={passkey.authPhase !== "idle"}
          >
            <span className="flex items-center justify-center gap-2">
              <FingerprintIcon />
              ورود بیومتریک
            </span>
          </PrimaryButton>
          <button
            type="button"
            onClick={() => setShowPhoneForm(true)}
            className="text-sm font-bold text-brand"
          >
            ورود با شمارهٔ دیگر
          </button>
        </div>
      </AuthSheet>
    );
  }

  return (
    <AuthSheet
      title="شهر ساختمانی"
      onBack={step !== "method" ? () => setStep("method") : undefined}
      onClose={() => router.push("/")}
    >
      {/* ══ STEP 1: روش ورود (login-with-mobile / login-with-email) ══ */}
      {step === "method" && (
        <div className="space-y-3">
          {/* tab switcher — mobile/email */}
          <div className="flex rounded-2xl bg-field p-1 ring-1 ring-inset ring-border-subtle">
            <button
              onClick={() => setTab("mobile")}
              className={`h-12 flex-1 rounded-xl text-base font-bold transition-all ${
                tab === "mobile"
                  ? "bg-white text-brand shadow ring-1 ring-border-subtle"
                  : "text-ink-secondary"
              }`}
            >
              شماره همراه
            </button>
            <button
              onClick={() => setTab("email")}
              className={`h-12 flex-1 rounded-xl text-base font-bold transition-all ${
                tab === "email"
                  ? "bg-white text-brand shadow ring-1 ring-border-subtle"
                  : "text-ink-secondary"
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
              autoComplete="username webauthn"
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

          {/* رمز عبور فقط وقتی حساب ایمیل موجود است (بررسی پس‌زمینه‌ای lookup-email) */}
          {tab === "email" && emailState === "known" && (
            <Field
              label="رمز عبور"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}

          {error && <p className="text-sm text-danger">{error}</p>}

          {tab === "mobile" ? (
            <>
              {/* ورود با موبایل = ورود با رمز یکبارمصرف */}
              <PrimaryButton onClick={sendOtp} loading={busy} disabled={!phone}>
                ادامه
              </PrimaryButton>
            </>
          ) : emailState === "new" ? (
            <>
              {/* ایمیل تازه‌است — مثل ثبت‌نام موبایل: مشخصات + کد تایید */}
              <PrimaryButton
                onClick={() =>
                  router.push(
                    `/register?mode=details&tab=email&email=${encodeURIComponent(email.trim())}${
                      params.get("redirect") ? `&redirect=${encodeURIComponent(params.get("redirect")!)}` : ""
                    }`,
                  )
                }
              >
                ادامه
              </PrimaryButton>
              <p className="text-center text-sm text-ink-secondary">
                حسابی با این ایمیل پیدا نشد؛ برای ساخت حساب ادامه دهید.
              </p>
            </>
          ) : (
            <>
              <PrimaryButton
                onClick={loginPassword}
                loading={busy}
                disabled={!email || !password || emailState === "checking"}
              >
                ورود
              </PrimaryButton>
              <div className="flex items-center justify-start text-sm font-bold text-brand">
                <button onClick={() => router.push("/recover")}>فراموشی رمز عبور</button>
              </div>
            </>
          )}

          {/* ادامه با حساب گوگل — GET /auth/google/redirect */}
          <GhostButton onClick={() => window.location.assign(new URL(`${apiBase}/auth/google/redirect`, window.location.origin).href)}>
            <GoogleIcon />
            ادامه با حساب گوگل
          </GhostButton>

          {/* Passkey — فقط وقتی دستگاه پشتیبانی کند.
              لودینگ فقط وقتی نمایش داده می‌شود که بررسی وجود passkey هنوز کامل نشده باشد؛
              وقتی آماده است (prefetch در پس‌زمینه) کلیک مستقیم پردهٔ اثر انگشت را باز می‌کند بدون هیچ اسپینری. */}
          {passkey.supported && (
            <GhostButton
              onClick={loginPasskey}
              loading={passkey.authPhase === "options" || passkey.authPhase === "verify"}
              disabled={passkey.authPhase !== "idle"}
            >
              <FingerprintIcon />
              ورود بیومتریک
            </GhostButton>
          )}

          <TermsNote />
        </div>
      )}

      {/* ══ STEP 3: کد تایید (Enter-mobile-OTP) ══ */}
      {step === "otp" && (
        <div className="space-y-4">
          <p className="text-center text-lg font-medium text-ink">کد تایید برای شما ارسال شد!</p>

          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-secondary">کد تایید :</span>
            <div className="flex items-center gap-2">
              <span className="num text-lg text-ink">{phone}</span>
              <button
                onClick={() => setStep("method")}
                aria-label="ویرایش شماره"
                className="text-success"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 3l4 4L8 20l-5 1 1-5L17 3z" />
                </svg>
              </button>
            </div>
          </div>

          <OtpInput value={otp} onChange={setOtp} />

          <Countdown seconds={119} />

          {error && <p className="text-center text-sm text-danger">{error}</p>}

          {/* ارسال مجدد — غیرفعال تا پایان تایمر */}
          <button
            disabled={otp.length < 4 ? true : undefined}
            className="h-12 w-full rounded-2xl bg-field text-lg text-ink-secondary"
          >
            ارسال مجدد کد فعال سازی
          </button>

          <PrimaryButton onClick={verifyOtp} loading={busy} disabled={otp.length < 4}>
            ورود
          </PrimaryButton>
        </div>
      )}
    </AuthSheet>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <span className={`size-6 border-2 ${LOADER_RING_CLASS}`} />
        </div>
      }
    >
      <LoginPageInner />
    </Suspense>
  );
}
