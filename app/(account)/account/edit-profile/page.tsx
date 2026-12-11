"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { userExtrasApi } from "@/lib/api/user-extras";
import { toApiError } from "@/lib/api/client";
import { userApi } from "@/lib/api/orders";
import { AccountShell } from "@/features/account/AccountShell";
import { Field, PrimaryButton } from "@/components/auth/AuthKit";
import { FORM_CARD } from "@/components/ui/Form";
import { usePasskey } from "@/features/auth/passkey/usePasskey";
import { AdminLocaleDateField } from "@/components/molecules/admin/AdminLocaleDateField";
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";

/**
 * Edit profile per Figma «edit-profile» + «User-Detail»:
 * name/family/email/phone form + لینک به صفحهٔ ورود بیومتریک (passkey)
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

  const { data: rawProfile } = useQuery<unknown>({
    queryKey: ["me"],
    queryFn: () => userApi.profile(),
    retry: false,
  });
  const data = useMemo(() => unpackProfile(rawProfile), [rawProfile]);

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
  // کاربران بدون رمز (ثبت‌نام OTP) هنگام تغییر ایمیل باید رمز جدید هم تعیین کنند
  const [needPassword, setNeedPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [newPassword2, setNewPassword2] = useState("");
  const [changeErr, setChangeErr] = useState<string | null>(null);

  // همگام‌سازی فرم با پروفایل واکشی‌شده — adjust-state-during-render (بجای setState همگام در effect)
  const [prevData, setPrevData] = useState(data);
  if (data !== prevData) {
    setPrevData(data);
    if (data) {
      setName(data.name ?? "");
      setFamily(data.family ?? "");
      setEmail(data.email ?? "");
      setBirthDate(data.birth_date ?? "");
    }
  }

  const save = async () => {
    setErr(null);
    setOk(false);
    try {
      // بک‌اند کلیدهای first_name/last_name را می‌پذیرد (name/family نادیده گرفته می‌شد)
      await userApi.updateProfile({
        first_name: name,
        last_name: family,
        birth_date: birthDate || undefined,
      });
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
        {/* لینک به ورود بیومتریک — فعال‌سازی passkey به صفحهٔ اختصاصی منتقل شد */}
        {passkey.supported === true && (
          <Link
            href="/account/biometric"
            className="flex items-center justify-between rounded-2xl border border-brand/30 bg-brand/5 p-4 transition-colors hover:bg-brand/10"
          >
            <div>
              <p className="text-sm font-bold text-ink">🔑 ورود بیومتریک (کلید عبور)</p>
              <p className="mt-1 text-xs leading-5 text-ink-secondary">
                {passkey.hasCredentials === true
                  ? "کلید عبور روی این دستگاه فعال است — مدیریت و افزودن دستگاه جدید"
                  : "ورود با اثر انگشت/چهره بدون کد پیامکی — فعال‌سازی"}
              </p>
            </div>
            <span className="shrink-0 text-ink-secondary">←</span>
          </Link>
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
          <AdminLocaleDateField
            label="تاریخ تولد (برای هدیه تولد 🎁)"
            value={birthDate}
            onChange={(iso) => setBirthDate(iso)}
            maxDate={new Date().toISOString().slice(0, 10)}
          />
          <Field label="شماره همراه" dir="ltr" value={data?.phone ?? "—"} readOnly className="opacity-70" />

          {/* ── تغییر موبایل (کد تایید) ── */}
          <details className="rounded-xl bg-surface-muted p-3 text-sm">
            <summary className="cursor-pointer font-bold text-ink-secondary">تغییر شماره همراه</summary>
            <div className="mt-3 space-y-2">
              <input placeholder="شماره جدید (09...)" dir="ltr" inputMode="numeric" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} className="num h-11 w-full rounded-xl bg-field px-4 text-sm outline-none" />
              {phoneStep === "verify" && (
                <>
                  <input placeholder="کد ۶ رقمی ارسال‌شده به شماره جدید" dir="ltr" inputMode="numeric" maxLength={6} value={phoneCode} onChange={(e) => setPhoneCode(e.target.value)} className="num h-11 w-full rounded-xl bg-field px-4 text-sm tracking-widest outline-none" />
                  <p className="text-[11px] leading-4 text-ink-muted">
                    در محیط دمو، پیامک واقعی ارسال نمی‌شود؛ کد در لاگ سرور (Render Logs → SMS SIMULATION) قابل مشاهده است.
                  </p>
                </>
              )}
              <button
                type="button"
                onClick={async () => {
                  setChangeErr(null);
                  try {
                    if (phoneStep === "idle") {
                      if (!isValidIranMobile(newPhone)) {
                        setChangeErr("شماره موبایل معتبر نیست");
                        return;
                      }
                      const res = await userExtrasApi.accountChanges.requestPhoneChange(normalizeIranMobile(newPhone));
                      setPhoneStep("verify");
                      setChangeErr(res?.message ?? null); // پیام بک‌اند: کد ارسال شد
                    } else {
                      const res = await userExtrasApi.accountChanges.verifyPhoneChange(phoneCode);
                      setPhoneStep("idle");
                      setNewPhone("");
                      setPhoneCode("");
                      setOk(true);
                      setChangeErr(res?.message ?? "شماره موبایل به‌روزرسانی شد.");
                      qc.invalidateQueries({ queryKey: ["me"] });
                    }
                  } catch (e) {
                    setChangeErr(toApiError(e).message || "تغییر شماره ناموفق بود");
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
              {emailStep === "idle" && needPassword && (
                <div className="space-y-2">
                  <input placeholder="تعیین رمز عبور جدید (حداقل ۸ کاراکتر، با حرف بزرگ/کوچک، عدد و کاراکتر خاص)" type="password" dir="ltr" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="h-11 w-full rounded-xl bg-field px-4 text-sm outline-none" />
                  <input placeholder="تکرار رمز عبور جدید" type="password" dir="ltr" value={newPassword2} onChange={(e) => setNewPassword2(e.target.value)} className="h-11 w-full rounded-xl bg-field px-4 text-sm outline-none" />
                </div>
              )}
              {emailStep === "verify" && (
                <input placeholder="کد تایید ارسال‌شده به ایمیل جدید" dir="ltr" inputMode="numeric" maxLength={6} value={emailCode} onChange={(e) => setEmailCode(e.target.value)} className="num h-11 w-full rounded-xl bg-field px-4 text-sm tracking-widest outline-none" />
              )}
              <button
                type="button"
                onClick={async () => {
                  setChangeErr(null);
                  try {
                    if (emailStep === "idle") {
                      const payload: { email: string; password?: string; password_confirmation?: string } = { email: newEmail };
                      if (needPassword) {
                        payload.password = newPassword;
                        payload.password_confirmation = newPassword2;
                      }
                      const res = await userExtrasApi.accountChanges.requestEmailChange(payload);
                      setNeedPassword(false);
                      setEmailStep("verify");
                      setChangeErr(res?.message ?? null); // پیام بک‌اند: ایمیل ارسال شد
                    } else {
                      const res = await userExtrasApi.accountChanges.verifyEmailChange(emailCode);
                      setEmailStep("idle");
                      setNewEmail("");
                      setEmailCode("");
                      setOk(true);
                      setChangeErr(res?.message ?? "ایمیل به‌روزرسانی شد.");
                      qc.invalidateQueries({ queryKey: ["me"] });
                    }
                  } catch (e) {
                    const apiErr = toApiError(e);
                    if (apiErr.errors && apiErr.errors.password) {
                      setNeedPassword(true);
                      setChangeErr("برای حساب‌های بدون رمز، تعیین رمز عبور جدید الزامی است.");
                    } else {
                      setChangeErr(apiErr.message || "تغییر ایمیل ناموفق بود");
                    }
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
