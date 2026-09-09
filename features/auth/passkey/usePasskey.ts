"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/lib/api/auth";
import { setToken, toApiError, api } from "@/lib/api/client";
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

  const registerMutation = useMutation({
    mutationFn: async (identity?: { phone?: string; email?: string; name?: string }) => {
      // Backend (PasskeyAuthController) requires identity to bind the credential
      const options = await authApi.passkeyRegisterOptions(identity);
      const credential = await registerPasskey(options.publicKey);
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
      });
    },
    onSuccess: onSuccessAuth,
  });

  const authenticateMutation = useMutation({
    mutationFn: async (args: { identity?: { phone?: string; email?: string }; conditional?: boolean; signal?: AbortSignal }) => {
      // بک‌اند در options هویت (phone یا email) را می‌پذیرد — در حالت conditional بدون هویت (discoverable)
      const options = await authApi.passkeyAuthenticateOptions(args.identity);
      const assertion = args.conditional
        ? await authenticatePasskeyConditional(options.publicKey, args.signal)
        : await authenticatePasskey(options.publicKey);
      return authApi.passkeyAuthenticate({
        authentication_id: options.authentication_id,
        credential: assertion,
      });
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
