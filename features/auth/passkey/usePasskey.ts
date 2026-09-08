"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/lib/api/auth";
import { setToken, toApiError } from "@/lib/api/client";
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

  const onSuccessAuth = (result: { token: string; user: unknown }) => {
    setToken(result.token);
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
    mutationFn: async (phone?: string) => {
      const options = await authApi.passkeyAuthenticateOptions(phone);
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
    (phone?: string) => authenticateMutation.mutateAsync(phone),
    [authenticateMutation],
  );

  return {
    /** null = still checking, true/false = platform support */
    supported,
    register,
    authenticate,
    isRegistering: registerMutation.isPending,
    isAuthenticating: authenticateMutation.isPending,
    error:
      toApiError(registerMutation.error ?? authenticateMutation.error).message ??
      null,
  };
}
