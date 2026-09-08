"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
