"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/lib/api/auth";
import { setToken, toApiError, api } from "@/lib/api/client";
import { deviceDisplayName } from "@/lib/device-name";
import { useQuery } from "@tanstack/react-query";
import {
  authenticatePasskey,
  authenticatePasskeyConditional,
  isPasskeySupported,
  isConditionalMediationAvailable,
  registerPasskey,
} from "./webauthn";

/**
 * Passkey hook — the "hybrid (Identity First)" UX:
 * - signup/first login via OTP; afterwards user upgrades to passkey (banner in account panel)
 * - login page shows "ورود با کلید عبور" only when the platform supports it
 */
/** نتیجه prefetch گزینه‌های احراز (parse شدهٔ پاسخ /passkeys/authenticate/options) */
export type PreparedPasskey = Promise<Awaited<ReturnType<typeof authApi.passkeyAuthenticateOptions>>>;

export function usePasskey() {
  const queryClient = useQueryClient();
  const [supported, setSupported] = useState<boolean | null>(null);

  useEffect(() => {
    isPasskeySupported().then(setSupported).catch(() => setSupported(false));
  }, []);

  const onSuccessAuth = (result: { token?: string; access_token?: string; user: unknown }) => {
    // بک‌اند passkey در پاسخ access_token برمی‌گرداند
    setToken(result.access_token ?? result.token ?? "");
    queryClient.invalidateQueries({ queryKey: ["me"] });
  };

  /** گزینه‌های احراز از پیش گرفته‌شده (پیش‌گرم بیومتریک) — بدون هیچ loading در UI */
  const [authPhase, setAuthPhase] = useState<"idle" | "options" | "webauthn" | "verify">("idle");
  const optionsRef = useRef<{ key: string; promise: PreparedPasskey; at: number; resolved: boolean; failed: boolean } | null>(null);

  /** prefetch در پس‌زمینه: با همین هویت گزینه‌ها را می‌گیرد تا کلیک کاربر بدون معطلی پردهٔ اثر انگشت را باز کند */
  const prepare = useCallback((identity?: { phone?: string; email?: string }) => {
    if (typeof window === "undefined") return;
    const key = identity?.phone || identity?.email || "";
    const cur = optionsRef.current;
    // چالش ۱۰ دقیقه اعتبار دارد (PasskeyService::CACHE_TTL_MINUTES) — تا ۸ دقیقه همان را نگه دار
    if (cur && cur.key === key && !cur.failed && Date.now() - cur.at < 8 * 60_000) return;
    const entry = { key, at: Date.now(), resolved: false, failed: false, promise: null as unknown as PreparedPasskey };
    const promise = authApi.passkeyAuthenticateOptions(identity).then(
      (r) => {
        entry.resolved = true;
        return r;
      },
      (e) => {
        entry.failed = true; // prefetch ناموفق (مثلاً شماره ناشناس) نباید کلیک بعدی را مسموم کند
        throw e;
      },
    );
    void promise.catch(() => undefined); // reject بی‌صاحب در پس‌زمینه نباشد
    entry.promise = promise;
    optionsRef.current = entry;
  }, []);

  /** گزینه‌های prefetch‌شدهٔ آماده موجود است؟ (کلیک در این حالت بدون هیچ لودینگ مستقیم پرده را باز می‌کند) */
  const peekReady = useCallback((identity?: { phone?: string; email?: string }) => {
    const key = identity?.phone || identity?.email || "";
    const cur = optionsRef.current;
    return !!cur && cur.key === key && cur.resolved && Date.now() - cur.at < 8 * 60_000;
  }, []);

  /** مصرف گزینه‌های prefetch‌شده (چالش یک‌بارمصرف است — بعد از برداشتن، کش خالی می‌شود) */
  const takeOptions = useCallback(
    (identity?: { phone?: string; email?: string }): PreparedPasskey => {
      const key = identity?.phone || identity?.email || "";
      const cur = optionsRef.current;
      if (cur && cur.key === key && !cur.failed && Date.now() - cur.at < 8 * 60_000) {
        optionsRef.current = null;
        return cur.promise;
      }
      return authApi.passkeyAuthenticateOptions(identity);
    },
    [],
  );

  const registerMutation = useMutation({
    mutationFn: async (identity?: { phone?: string; email?: string; name?: string }) => {
      // Backend (PasskeyAuthController) requires identity to bind the credential
      const options = await authApi.passkeyRegisterOptions(identity);
      const credential = await registerPasskey(options.publicKey);
      // نام خودکار دستگاه برای لیست کلیدها — کاربر می‌فهمد هر کلید کدام دستگاه است
      const label = deviceDisplayName(identity?.name);
      // رجیستری محلی دستگاه — برای پاک‌سازی محلی هنگام حذف کلید از پنل
      try {
        const REG = "city_passkey_ids";
        const ids: string[] = JSON.parse(localStorage.getItem(REG) ?? "[]");
        if (credential.rawId && !ids.includes(credential.rawId)) {
          ids.push(credential.rawId);
          localStorage.setItem(REG, JSON.stringify(ids));
        }
      } catch { /* storage unavailable */ }
      return authApi.passkeyRegister({
        registration_id: options.registration_id,
        credential,
        ...identity,
        name: label,
      });
    },
    onSuccess: onSuccessAuth,
  });

  const authenticateMutation = useMutation({
    mutationFn: async (args: { identity?: { phone?: string; email?: string }; conditional?: boolean; signal?: AbortSignal }) => {
      // حالت conditional (پیشنهاد کیبورد) در پس‌زمینه اجرا می‌شود — هرگز نباید loading دکمه را درگیر کند
      const silent = args.conditional === true;
      try {
        const ready = !silent && peekReady(args.identity);
        // گزینه‌ها از prefetch مصرف می‌شوند؛ اگر آماده نبودند همان‌جا گرفته می‌شود (فقط این لحظه لودینگ دیده می‌شود)
        const optionsPromise = takeOptions(args.identity);
        if (!silent) setAuthPhase(ready ? "webauthn" : "options");
        // بک‌اند در options هویت (phone یا email) را می‌پذیرد — در حالت conditional بدون هویت (discoverable)
        const options = await optionsPromise;
        if (!silent) setAuthPhase("webauthn"); // پردهٔ اثر انگشت باز می‌شود — لودینگ لازم نیست
        const assertion = args.conditional
          ? await authenticatePasskeyConditional(options.publicKey, args.signal)
          : await authenticatePasskey(options.publicKey);
        if (!silent) setAuthPhase("verify"); // تایید سرور — کوتاه
        return await authApi.passkeyAuthenticate({
          authentication_id: options.authentication_id,
          credential: assertion,
        });
      } finally {
        if (!silent) setAuthPhase("idle");
      }
    },
    onSuccess: onSuccessAuth,
  });

  const register = useCallback(
    (identity?: { phone?: string; email?: string; name?: string }) =>
      registerMutation.mutateAsync(identity),
    [registerMutation],
  );

  const authenticate = useCallback(
    (identity?: { phone?: string; email?: string }) =>
      authenticateMutation.mutateAsync({ identity }),
    [authenticateMutation],
  );

  /**
   * Conditional UI — پیشنهاد passkey داخل input (بدون هیچ پنجرهٔ انتخاب).
   * باید در mount صفحهٔ لاگین شروع شود؛ وقتی کاربر پیشنهاد کیبورد را تپ کرد resolve می‌شود.
   * signal برای لغو هنگام unmount/تب عوض‌کردن.
   */
  const startConditionalLogin = useCallback(
    (signal?: AbortSignal) =>
      authenticateMutation.mutateAsync({ conditional: true, signal }),
    [authenticateMutation],
  );

  /** کلیدهای عبور ثبت‌شدهٔ کاربر لاگین‌شده — فقط وقتی توکن وجود دارد */
  const credentialsQuery = useQuery<{ data: { id: number; name: string | null; last_used_at: string | null }[] }>({
    queryKey: ["passkeys-my"],
    queryFn: () => api.get("/passkeys/my").then((r) => r.data),
    enabled: typeof window !== "undefined" && !!localStorage.getItem("shahre_sk_token"),
    staleTime: 30_000,
  });

  /** Conditional UI (passkey autofill داخل input) پشتیبانی می‌شود؟ */
  const [conditionalSupported, setConditionalSupported] = useState<boolean | null>(null);
  useEffect(() => {
    isConditionalMediationAvailable().then(setConditionalSupported).catch(() => setConditionalSupported(false));
  }, []);

  return {
    /** null = still checking, true/false = platform support */
    supported,
    register,
    authenticate,
    isRegistering: registerMutation.isPending,
    isAuthenticating: authenticateMutation.isPending,
    /** فاز فعلی ورود بیومتریک: options=در حال گرفتن چالش (لودینگ) | webauthn=پردهٔ اثر انگشت باز (بدون لودینگ) */
    authPhase,
    /** prefetch گزینه‌های احراز در پس‌زمینه — بدون هیچ feedback در UI */
    prepare,
    /** Conditional UI (passkey autofill داخل input) پشتیبانی می‌شود؟ */
    conditionalSupported,
    /** شروع شنود conditional passkey — وقتی کاربر پیشنهاد کیبورد را تپ کرد resolve می‌شود */
    startConditionalLogin,
    /** کاربر حداقل یک کلید عبور ثبت‌شده دارد (undefined = در حال بررسی) */
    hasCredentials: credentialsQuery.data ? credentialsQuery.data.data.length > 0 : undefined,
    /** بعد از ثبت موفق، کش لیست را invalidate کن */
    refreshCredentials: () => queryClient.invalidateQueries({ queryKey: ["passkeys-my"] }),
    error:
      toApiError(registerMutation.error ?? authenticateMutation.error).message ??
      null,
  };
}

/** حذف شناسه‌های کلید از رجیستری محلی دستگاه (بعد از حذف از سرور) */
export function purgeLocalPasskeyIds(removedCredentialIds: (string | undefined)[]) {
  try {
    const REG = "city_passkey_ids";
    const ids: string[] = JSON.parse(localStorage.getItem(REG) ?? "[]");
    const filtered = ids.filter((x) => !removedCredentialIds.includes(x));
    localStorage.setItem(REG, JSON.stringify(filtered));
  } catch { /* storage unavailable */ }
}
