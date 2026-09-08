"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthSheet, Field, PrimaryButton } from "@/components/auth/AuthKit";
import { authApi } from "@/lib/api/auth";
import { toApiError } from "@/lib/api/client";

/** Recover-email-password per Figma: helper text + email + «دریافت کد تاییید» */
export default function RecoverPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSheet title="شهر ساختمانی" onClose={() => router.push("/login")}>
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
        {sent && (
          <p className="text-center text-sm text-success">
            کد تایید به ایمیل شما ارسال شد. لطفاً صندوق ورودی را بررسی کنید.
          </p>
        )}

        <PrimaryButton onClick={submit} loading={busy} disabled={!email}>
          {sent ? "ارسال مجدد کد تاییید" : "دریافت کد تاییید"}
        </PrimaryButton>
      </div>
    </AuthSheet>
  );
}
