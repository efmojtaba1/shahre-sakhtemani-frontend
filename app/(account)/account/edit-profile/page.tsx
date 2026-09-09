"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { userExtrasApi } from "@/lib/api/user-extras";
import { toApiError } from "@/lib/api/client";
import { userApi } from "@/lib/api/orders";
import { AccountShell } from "@/features/account/AccountShell";
import { Field, PrimaryButton } from "@/components/auth/AuthKit";
import { FORM_CARD } from "@/components/ui/Form";
import { usePasskey } from "@/features/auth/passkey/usePasskey";

/**
 * Edit profile per Figma «edit-profile» + «User-Detail»:
 * name/family/email/phone form + Passkey upgrade banner (hybrid strategy:
 * after OTP signup, offer passkey activation inside the panel).
 */
interface Profile {
  name: string;
  family?: string;
  email?: string;
  phone: string;
  birth_date?: string;
}

/** پاسخ UserResource بک‌اند به شکل {data: {...}} است و فیلدها first_name/last_name */
function unpackProfile(raw: unknown): Profile | null {
  const body = (raw as { data?: Record<string, unknown> })?.data ?? (raw as Record<string, unknown>);
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  return {
    name: (b.name ?? b.first_name ?? "") as string,
    family: (b.family ?? b.last_name ?? "") as string,
    email: (b.email ?? "") as string,
    phone: (b.phone ?? "") as string,
    birth_date: (b.birth_date ?? "") as string,
  };
}

export default function EditProfilePage() {
  const qc = useQueryClient();
  const passkey = usePasskey();
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [passkeyOk, setPasskeyOk] = useState(false);
  const [passkeyErr, setPasskeyErr] = useState<string | null>(null);

  const activatePasskey = async () => {
    setPasskeyErr(null);
    try {
      await passkey.register({
        phone: data?.phone || undefined,
        email: email || undefined,
        name,
      });
      setPasskeyOk(true);
      passkey.refreshCredentials();
    } catch (e) {
      setPasskeyErr(toApiError(e).message || passkey.error || "ثبت کلید عبور ناموفق بود");
    }
  };

  const { data: rawProfile } = useQuery<unknown>({
    queryKey: ["me"],
    queryFn: () => userApi.profile(),
    retry: false,
  });
  const data = unpackProfile(rawProfile);

  const [name, setName] = useState("");
  const [family, setFamily] = useState("");
  const [email, setEmail] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [phoneStep, setPhoneStep] = useState<"idle" | "verify">("idle");
  const [phoneCode, setPhoneCode] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [emailStep, setEmailStep] = useState<"idle" | "verify">("idle");
  const [emailCode, setEmailCode] = useState("");
  const [changeErr, setChangeErr] = useState<string | null>(null);

  useEffect(() => {
    if (data) {
      setName(data.name ?? "");
      setFamily(data.family ?? "");
      setEmail(data.email ?? "");
      setBirthDate(data.birth_date ?? "");
    }
  }, [data]);

  const save = async () => {
    setErr(null);
    setOk(false);
    try {
      await userApi.updateProfile({ name, family, email, birth_date: birthDate || undefined });
      setOk(true);
      qc.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      setErr(toApiError(e).message);
    }
  };

  return (
    <AccountShell>
      <h1 className="mb-4 text-right text-xl font-bold text-ink-secondary">ویرایش حساب کاربری</h1>

      <div className="max-w-lg space-y-4">
        {/* Passkey status — از endpoint واقعی /passkeys/my (باقی می‌ماند بعد از رفرش) */}
        {passkey.supported === true && passkey.hasCredentials === true && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-success/30 bg-success/5 p-4">
            <div>
              <p className="text-sm font-bold text-ink">🔑 کلید عبور فعال است</p>
              <p className="mt-1 text-xs leading-5 text-ink-secondary">
                ورود با اثر انگشت/چهره روی این دستگاه فعال است — از صفحهٔ ورود استفاده کن.
              </p>
            </div>
            <button
              onClick={activatePasskey}
              disabled={passkey.isRegistering}
              className="shrink-0 rounded-xl border border-brand/40 px-4 py-2 text-xs font-bold text-brand transition-colors hover:bg-brand/5 disabled:opacity-60"
            >
              {passkey.isRegistering ? "..." : "+ کلید اضافی"}
            </button>
          </div>
        )}
        {passkey.supported === true && passkey.hasCredentials === false && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand/30 bg-brand/5 p-4">
            <div>
              <p className="text-sm font-bold text-ink">🔒 امنیت حساب را بالا ببرید</p>
              <p className="mt-1 text-xs leading-5 text-ink-secondary">
                با فعال‌سازی کلید عبور، ورودهای بعدی فقط با اثر انگشت/چهره — بدون کد پیامکی.
              </p>
            </div>
            <button
              onClick={activatePasskey}
              disabled={passkey.isRegistering}
              className="shrink-0 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
            >
              {passkey.isRegistering ? "..." : passkeyOk ? "✓ فعال شد" : "فعال‌سازی"}
            </button>
          </div>
        )}
        {passkeyErr && (
          <p className="rounded-xl bg-danger/10 p-3 text-xs text-danger">{passkeyErr}</p>
        )}
        {passkey.supported === false && (
          <p className="rounded-xl bg-surface-muted p-3 text-xs text-ink-muted">
            دستگاه شما از کلید عبور پشتیبانی نمی‌کند.
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          className={FORM_CARD + " space-y-4"}
        >
          <Field label="نام" value={name} onChange={(e) => setName(e.target.value)} />
          <Field label="نام خانوادگی" value={family} onChange={(e) => setFamily(e.target.value)} />
          <Field label="ایمیل" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field
            label="تاریخ تولد (برای هدیه تولد 🎁)"
            type="date"
            dir="ltr"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
          />
          <Field label="شماره همراه" dir="ltr" value={data?.phone ?? "—"} readOnly className="opacity-70" />

          {/* ── تغییر موبایل (کد تایید) ── */}
          <details className="rounded-xl bg-surface-muted p-3 text-sm">
            <summary className="cursor-pointer font-bold text-ink-secondary">تغییر شماره همراه</summary>
            <div className="mt-3 space-y-2">
              <input placeholder="شماره جدید (09...)" dir="ltr" inputMode="numeric" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} className="num h-11 w-full rounded-xl bg-field px-4 text-sm outline-none" />
              {phoneStep === "verify" && (
                <input placeholder="کد ۶ رقمی ارسال‌شده" dir="ltr" inputMode="numeric" maxLength={6} value={phoneCode} onChange={(e) => setPhoneCode(e.target.value)} className="num h-11 w-full rounded-xl bg-field px-4 text-sm tracking-widest outline-none" />
              )}
              <button
                type="button"
                onClick={async () => {
                  setChangeErr(null);
                  try {
                    if (phoneStep === "idle") {
                      await userExtrasApi.accountChanges.requestPhoneChange(newPhone);
                      setPhoneStep("verify");
                    } else {
                      await userExtrasApi.accountChanges.verifyPhoneChange(phoneCode);
                      setPhoneStep("idle");
                      setOk(true);
                      qc.invalidateQueries({ queryKey: ["me"] });
                    }
                  } catch {
                    setChangeErr("تغییر شماره ناموفق — کد/شماره را چک کنید");
                  }
                }}
                className="h-10 w-full rounded-xl bg-field text-sm font-bold text-brand hover:bg-surface-lavender"
              >
                {phoneStep === "idle" ? "ارسال کد تایید" : "تایید و ثبت شماره"}
              </button>
            </div>
          </details>

          {/* ── تغییر ایمیل (کد تایید) ── */}
          <details className="rounded-xl bg-surface-muted p-3 text-sm">
            <summary className="cursor-pointer font-bold text-ink-secondary">تغییر ایمیل با کد تایید</summary>
            <div className="mt-3 space-y-2">
              <input placeholder="ایمیل جدید" dir="ltr" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="h-11 w-full rounded-xl bg-field px-4 text-sm outline-none" />
              {emailStep === "verify" && (
                <input placeholder="کد ۶ رقمی ارسال‌شده" dir="ltr" inputMode="numeric" maxLength={6} value={emailCode} onChange={(e) => setEmailCode(e.target.value)} className="num h-11 w-full rounded-xl bg-field px-4 text-sm tracking-widest outline-none" />
              )}
              <button
                type="button"
                onClick={async () => {
                  setChangeErr(null);
                  try {
                    if (emailStep === "idle") {
                      await userExtrasApi.accountChanges.requestEmailChange(newEmail);
                      setEmailStep("verify");
                    } else {
                      await userExtrasApi.accountChanges.verifyEmailChange(emailCode);
                      setEmailStep("idle");
                      setOk(true);
                      qc.invalidateQueries({ queryKey: ["me"] });
                    }
                  } catch {
                    setChangeErr("تغییر ایمیل ناموفق — کد/ایمیل را چک کنید");
                  }
                }}
                className="h-10 w-full rounded-xl bg-field text-sm font-bold text-brand hover:bg-surface-lavender"
              >
                {emailStep === "idle" ? "ارسال کد تایید" : "تایید و ثبت ایمیل"}
              </button>
            </div>
          </details>

          {changeErr && <p className="text-sm text-danger">{changeErr}</p>}

          {ok && <p className="text-sm text-success">تغییرات ذخیره شد ✓</p>}
          {err && <p className="text-sm text-danger">{err}</p>}

          <PrimaryButton type="submit" className="h-12 w-full">
            ذخیره تغییرات
          </PrimaryButton>
        </form>
      </div>
    </AccountShell>
  );
}
