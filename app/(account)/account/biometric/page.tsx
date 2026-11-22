"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePasskey } from "@/features/auth/passkey/usePasskey";
import { AccountShell } from "@/features/account/AccountShell";
import { api, toApiError } from "@/lib/api/client";

interface PasskeyRow {
  id: number;
  name: string | null;
  credential_id?: string;
  last_used_at: string | null;
  created_at: string | null;
}

/** تاریخ شمسی ساده از ISO */
function faDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

/**
 * ورود بیومتریک (Passkey) — ساخت کلید برای این دستگاه + مدیریت کلیدهای حساب.
 * نکته: /passkeys/my کلیدهای «حساب» را می‌دهد نه «این دستگاه» — پس ساخت کلید جدید همیشه در دسترس است.
 */
export default function BiometricLoginPage() {
  const passkey = usePasskey();
  const [ok, setOk] = useState(false);
  const [alreadyActive, setAlreadyActive] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // لیست کلیدهای حساب — مستقل از کش هوک تا بعد از حذف فوری به‌روز شود
  const list = useQuery<{ data: PasskeyRow[] }>({
    queryKey: ["passkeys-my"],
    queryFn: () => api.get("/passkeys/my").then((r) => r.data),
    enabled: passkey.supported !== false,
  });

  const [deletingId, setDeletingId] = useState<number | null>(null);
  const removeKey = async (id: number) => {
    if (!confirm("این کلید عبور حذف شود؟ ورود بیومتریک روی آن دستگاه دیگر کار نخواهد کرد.")) return;
    setDeletingId(id);
    setErr(null);
    try {
      await api.delete(`/passkeys/${id}`);
      await list.refetch();
      passkey.refreshCredentials();
    } catch (e) {
      setErr(toApiError(e).message || "حذف کلید ناموفق بود");
    } finally {
      setDeletingId(null);
    }
  };

  const activate = async () => {
    setErr(null);
    try {
      const profile = await api.get("/user/profile").then((r) => r.data);
      const body = (profile?.data ?? profile) as Record<string, unknown>;
      const phone = (body?.phone as string) || undefined;
      const email = (body?.email as string) || undefined;
      const name = ((body?.first_name ?? body?.name) as string) || undefined;

      if (!phone && !email) throw new Error("شماره همراه یا ایمیل حساب یافت نشد.");

      await passkey.register({ phone, email, name });
      setOk(true);
      await list.refetch();
      passkey.refreshCredentials();
    } catch (e) {
      const raw = `${toApiError(e).message} ${e instanceof Error ? e.message : ""}`;
      // کلید همین دستگاه از قبل ثبت شده — پیام اختصاصی نمایش بده
      if (/already registered|InvalidStateError/i.test(raw)) {
        setOk(true);
        setAlreadyActive(true);
        setErr(null);
        return;
      }
      setErr(toApiError(e).message || passkey.error || "ثبت کلید عبور ناموفق بود");
    }
  };

  const rows = list.data?.data ?? [];

  // آیا این دستگاهِ فعلی کلید دارد؟ (تطبیق رجیستری محلی با شناسه‌های سرور)
  const [localIds, setLocalIds] = useState<string[]>([]);
  useEffect(() => {
    let ids: string[] = [];
    try {
      ids = JSON.parse(localStorage.getItem("city_passkey_ids") ?? "[]");
    } catch {
      ids = [];
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localIds فقط از localStorage خواندنی است (browser-only)؛ خواندن در رندر SSR/hydration را می‌شکند
    setLocalIds(ids);
  }, [ok, alreadyActive]);

  // نرمال‌سازی base64url برای مقایسه (حذف padding + یکسان‌سازی حروف) — فرمت localStorage (مرورگر) با فرمت سرور ممکن است فرق کند
  const normB64 = (s: string) => s.replace(/=+$/, "").replace(/-/g, "+").replace(/_/g, "/");
  const deviceHasCredentialId = (credId?: string) =>
    !!credId && localIds.some((lid) => normB64(lid) === normB64(credId));
  const deviceHasKey =
    rows.length > 0 && rows.some((k) => deviceHasCredentialId(k.credential_id));

  return (
    <AccountShell>
      <h1 className="mb-4 text-right text-xl font-bold text-ink-secondary">ورود بیومتریک</h1>

      <div className="max-w-lg space-y-4">
        {passkey.supported === false && (
          <p className="rounded-xl bg-surface-muted p-4 text-sm text-ink-muted">
            دستگاه یا مرورگر شما از ورود بیومتریک (کلید عبور) پشتیبانی نمی‌کند.
          </p>
        )}

        {passkey.supported === true && (
          <>
            {ok || alreadyActive || deviceHasKey ? (
              /* این دستگاه کلید دارد */
              <div className="rounded-2xl border border-success/30 bg-success/5 p-5">
                <p className="text-base font-bold text-ink">
                  <span className="ml-1.5 inline-block align-middle text-success">✔</span>
                  ورود بیومتریک فعال است
                </p>
                <p className="mt-2 text-sm leading-6 text-ink-secondary">
                  هنگام ورود، گزینهٔ «ورود با کلید عبور» روی همین دستگاه کار می‌کند — مستقیم با اثر انگشت/چهره وارد می‌شوی.
                </p>
                <ul className="mt-3 space-y-1.5 text-xs leading-5 text-ink-secondary">
                  <li>• اگر موقع ذخیره گزینهٔ «حفظ در اکانت گوگل/اپل» را انتخاب کنی، کلید بین دستگاه‌هایت همگام می‌شود.</li>
                  <li>• کلید هرگز کامل به سرور ما ارسال نمی‌شود؛ فقط بخش عمومی‌اش ذخیره می‌شود.</li>
                </ul>
              </div>
            ) : (
              /* این دستگاه کلید ندارد (حتی اگر حساب روی دستگاه دیگری کلید داشته باشد) */
              <div className="rounded-2xl border border-brand/30 bg-brand/5 p-5">
                <p className="text-base font-bold text-ink">
                  <span className="ml-1.5 inline-block align-middle">🔓</span>
                  ساخت کلید عبور برای این دستگاه
                </p>
                <p className="mt-2 text-sm leading-6 text-ink-secondary">
                  {rows.length > 0
                    ? "این حساب روی دستگاه دیگری کلید عبور دارد؛ ولی روی همین دستگاه هنوز کلیدی ساخته نشده. برای ورود با اثر انگشت روی همین دستگاه، یک کلید جدید بساز."
                    : "برای ورود سریع با اثر انگشت، چهره یا PIN روی همین دستگاه/مرورگر، یک کلید عبور جدید بساز. هر دستگاه کلید مستقل خودش را دارد."}
                </p>
                <ul className="mt-3 space-y-1.5 text-xs leading-5 text-ink-secondary">
                  <li>• اگر موقع ذخیره گزینهٔ «حفظ در اکانت گوگل/اپل» را انتخاب کنی، کلید بین دستگاه‌هایت همگام می‌شود.</li>
                  <li>• کلید هرگز کامل به سرور ما ارسال نمی‌شود؛ فقط بخش عمومی‌اش ذخیره می‌شود.</li>
                </ul>
                <button
                  onClick={activate}
                  disabled={passkey.isRegistering}
                  className="mt-4 h-11 w-full rounded-xl bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
                >
                  {passkey.isRegistering ? "..." : "فعال‌سازی برای این دستگاه"}
                </button>
              </div>
            )}
          </>
        )}

        {/* ── مدیریت کلیدهای حساب ── */}
        <div className="rounded-2xl border border-border-subtle bg-white p-4 dark:border-white/10 dark:bg-zinc-800">
          <p className="text-sm font-bold text-ink">🗝️ کلیدهای عبور حساب</p>
          {list.isLoading ? (
            <div className="mt-3 h-12 animate-pulse rounded-xl bg-surface-muted" />
          ) : rows.length === 0 ? (
            <p className="mt-2 text-xs text-ink-muted">هنوز کلیدی ثبت نشده است.</p>
          ) : (
            <ul className="mt-3 divide-y divide-gray-100 dark:divide-white/10">
              {rows.map((k) => {
                const isThisDevice = deviceHasCredentialId(k.credential_id);
                return (
                <li key={k.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {k.name || `کلید عبور #${k.id}`}
                      {isThisDevice && (
                        <span className="badge-center ms-1.5 inline-block rounded-full bg-brand/10 px-2 py-0.5 align-middle text-[10px] font-bold text-brand">
                          این دستگاه
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      ساخته: {faDate(k.created_at)} • آخرین استفاده: {faDate(k.last_used_at)}
                    </p>
                  </div>
                  <button
                    onClick={() => removeKey(k.id)}
                    disabled={deletingId === k.id}
                    className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold text-danger transition-colors hover:bg-danger/10 disabled:opacity-60"
                  >
                    {deletingId === k.id ? "..." : "حذف"}
                  </button>
                </li>
                );
              })}
            </ul>
          )}
          <p className="mt-2 text-[11px] leading-4 text-ink-muted">
            حذف کلید از این لیست فقط ورود بیومتریک سمت سرور را قطع می‌کند؛ کلید ذخیره‌شده در
            دستگاه/مرورگر را هم از تنظیمات همان مرورگر پاک کن.
          </p>
        </div>

        {err && <p className="rounded-xl bg-danger/10 p-3 text-xs text-danger">{err}</p>}
      </div>
    </AccountShell>
  );
}
