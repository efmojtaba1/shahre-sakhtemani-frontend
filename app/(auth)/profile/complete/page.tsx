"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthSheet, Field, PrimaryButton } from "@/components/auth/AuthKit";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCompleteProfile, useProfile } from "@/hooks/queries/use-profile";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import { isProfileIncomplete, sanitizeRedirect } from "@/lib/auth/post-login-redirect";
import { toApiError } from "@/lib/api/client";

/**
 * فرم تکمیل اجباری پروفایل پس از ورود.
 *
 * مقصدهای امن در ?redirect= نگه داشته می‌شود تا بعد از تکمیل، کاربر به همان
 * صفحه‌ای که قصدش را داشت برگردد (مثلاً سبد خرید یا پنل تامین‌کننده).
 * ایمیل/موبایل اینجا فقط نمایش داده می‌شوند؛ تغییرشان از مسیر امن
 * تنظیمات حساب با تایید کد یک‌بارمصرف انجام می‌شود.
 */
function ProfileCompletionInner() {
  const router = useRouter();
  const params = useSearchParams();
  const redirect = sanitizeRedirect(params.get("redirect")) ?? "/";
  const { locale } = useLocale();
  const profileQuery = useProfile();
  const complete = useCompleteProfile();

  const profile = profileQuery.data;
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [touched, setTouched] = useState(false);
  const [prefilled, setPrefilled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // پیش‌پر کردن از پروفایل فعلی (فقط یک‌بار، تا تایپ کاربر بازنویسی نشود)
  useEffect(() => {
    if (!profile || prefilled) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- پیش‌پر کردن بعد از رسیدن دادهٔ سرور فقط در effect ممکن است
    setFirstName(profile.first_name ?? profile.name ?? "");
    setLastName(profile.last_name ?? "");
    setPrefilled(true);
  }, [profile, prefilled]);

  // پروفایل از قبل کامل است → فرم دوباره نشان داده نشود
  useEffect(() => {
    if (profile && !isProfileIncomplete(profile)) {
      router.replace(redirect);
    }
  }, [profile, redirect, router]);

  const phone = profile?.mobile ?? profile?.phone ?? null;
  const email = profile?.email ?? null;

  const errors = useMemo(() => {
    const result: { first_name?: string; last_name?: string } = {};
    if (firstName.trim().length < 2) result.first_name = "نام را کامل وارد کنید";
    if (lastName.trim().length < 2) result.last_name = "نام خانوادگی را کامل وارد کنید";
    return result;
  }, [firstName, lastName]);

  const submit = async () => {
    setTouched(true);
    setError(null);
    if (errors.first_name || errors.last_name) return;
    try {
      await complete.mutateAsync({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
      });
      router.replace(redirect);
    } catch (e) {
      setError(toApiError(e).message);
    }
  };

  if (profileQuery.isError) {
    return (
      <AuthSheet title="تکمیل اطلاعات حساب">
        <p className="mb-4 text-center text-sm leading-6 text-ink-secondary">
          برای ادامه باید وارد حساب کاربری خود شوید.
        </p>
        <PrimaryButton
          onClick={() =>
            router.replace(`/login?redirect=${encodeURIComponent(redirect)}`)
          }
        >
          ورود به حساب
        </PrimaryButton>
      </AuthSheet>
    );
  }

  return (
    <AuthSheet title="تکمیل اطلاعات حساب" onClose={() => router.replace(redirect)}>
      <p className="mb-4 text-center text-sm leading-6 text-ink-secondary">
        برای ادامه، نام و نام خانوادگی خود را کامل کنید.
      </p>

      <div className="space-y-4">
        <Field
          label="نام"
          value={firstName}
          maxLength={50}
          autoComplete="given-name"
          onChange={(e) => setFirstName(e.target.value)}
          error={touched ? errors.first_name : undefined}
        />
        <Field
          label="نام خانوادگی"
          value={lastName}
          maxLength={50}
          autoComplete="family-name"
          onChange={(e) => setLastName(e.target.value)}
          error={touched ? errors.last_name : undefined}
        />

        {(phone || email) && (
          <div className="rounded-2xl bg-field px-5 py-4 text-sm leading-6 text-ink-secondary">
            <p className="mb-1 font-bold text-brand">اطلاعات تماس تأییدشده</p>
            {phone && (
              <p dir="ltr" className="text-left">
                {formatMobileForDisplay(phone, locale)}
              </p>
            )}
            {email && (
              <p dir="ltr" className="break-all text-left">
                {email}
              </p>
            )}
            <p className="mt-1 text-xs">
              این اطلاعات از این فرم تغییر نمی‌کنند؛ برای تغییر به تنظیمات حساب بروید.
            </p>
          </div>
        )}

        {error && <p className="text-center text-sm text-danger">{error}</p>}

        <PrimaryButton className="mt-2" loading={complete.isPending} onClick={submit}>
          ثبت و ادامه
        </PrimaryButton>
      </div>
    </AuthSheet>
  );
}

export default function ProfileCompletionPage() {
  return (
    <Suspense fallback={<p className="p-6 text-center text-sm">…</p>}>
      <ProfileCompletionInner />
    </Suspense>
  );
}
