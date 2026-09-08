"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { userExtrasApi } from "@/lib/api/user-extras";
import { toApiError } from "@/lib/api/client";
import { userApi } from "@/lib/api/orders";
import { AccountShell } from "@/features/account/AccountShell";
import { Field, PrimaryButton } from "@/components/auth/AuthKit";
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

export default function EditProfilePage() {
  const qc = useQueryClient();
  const passkey = usePasskey();
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const { data } = useQuery<Profile>({
    queryKey: ["me"],
    queryFn: () => userApi.profile(),
    retry: false,
  });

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
        {/* Passkey upgrade banner — hybrid strategy from فرآیند Passkey docs */}
        {passkey.supported === true && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand/30 bg-brand/5 p-4">
            <div>
              <p className="text-sm font-bold text-ink">🔒 امنیت حساب را بالا ببرید</p>
              <p className="mt-1 text-xs leading-5 text-ink-secondary">
                با فعال‌سازی کلید عبور، ورودهای بعدی فقط با اثر انگشت/چهره — بدون کد پیامکی.
              </p>
            </div>
            <button
              onClick={() => passkey.register({ phone: data?.phone, email: email || undefined, name })}
              disabled={passkey.isRegistering}
              className="shrink-0 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
            >
              {passkey.isRegistering ? "..." : "فعال‌سازی"}
            </button>
          </div>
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
          className="space-y-4 rounded-2xl bg-white p-6 shadow-[0_2px_10px_rgba(48,48,66,0.05)]"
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
                  } catch (e) {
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
