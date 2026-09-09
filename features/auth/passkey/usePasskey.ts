"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/lib/api/auth";
import { setToken, toApiError, api } from "@/lib/api/client";
import { useQuery } from "@tanstack/react-query";
import {
  authenticatePasskey,
  isPasskeySupported,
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
      return authApi.passkeyRegister({
        registration_id: options.registration_id,
        credential,
        ...identity,
      });
    },
    onSuccess: onSuccessAuth,
  });

  const authenticateMutation = useMutation({
    mutationFn: async (identity?: { phone?: string; email?: string }) => {
      // بک‌اند در options هویت (phone یا email) را الزامی دارد
      const options = await authApi.passkeyAuthenticateOptions(identity);
      const assertion = await authenticatePasskey(options.publicKey);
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
      authenticateMutation.mutateAsync(identity),
    [authenticateMutation],
  );

  /** کلیدهای عبور ثبت‌شدهٔ کاربر لاگین‌شده — فقط وقتی توکن وجود دارد */
  const credentialsQuery = useQuery<{ data: { id: number; name: string | null; last_used_at: string | null }[] }>({
    queryKey: ["passkeys-my"],
    queryFn: () => api.get("/passkeys/my").then((r) => r.data),
    enabled: typeof window !== "undefined" && !!localStorage.getItem("shahre_sk_token"),
    staleTime: 30_000,
  });

  return {
    /** null = still checking, true/false = platform support */
    supported,
    register,
    authenticate,
    isRegistering: registerMutation.isPending,
    isAuthenticating: authenticateMutation.isPending,
    /** کاربر حداقل یک کلید عبور ثبت‌شده دارد (undefined = در حال بررسی) */
    hasCredentials: credentialsQuery.data ? credentialsQuery.data.data.length > 0 : undefined,
    /** بعد از ثبت موفق، کش لیست را invalidate کن */
    refreshCredentials: () => queryClient.invalidateQueries({ queryKey: ["passkeys-my"] }),
    error:
      toApiError(registerMutation.error ?? authenticateMutation.error).message ??
      null,
  };
}
