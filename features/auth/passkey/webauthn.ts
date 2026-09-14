/**
 * WebAuthn helpers — base64url ↔ ArrayBuffer + navigator.credentials wrappers.
 * Mirrors the flows proven in «شبیه‌سازی فرانت‌افزار برای ثبت نام/ورود پس کی.docx»
 * against PasskeyAuthController (register/options → register, authenticate/options → authenticate).
 */

// ── base64url codecs (from your simulation scripts, production-ready) ──
export function bufferFromBase64Url(base64Url: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

// ── support check ────────────────────────────────────────────────
export async function isPasskeySupported(): Promise<boolean> {
  if (typeof window === "undefined" || !window.PublicKeyCredential) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

// ── registration (sign-up a new passkey) ─────────────────────────
export interface WebAuthnRegistrationResult {
  id: string;
  rawId: string;
  type: string;
  response: {
    attestationObject: string;
    clientDataJSON: string;
    transports?: string[];
  };
}

export async function registerPasskey(
  optionsJSON: Record<string, unknown>,
): Promise<WebAuthnRegistrationResult> {
  const pk = optionsJSON as {
    challenge: string;
    rp: { id?: string; name: string };
    user: { id: string; name: string; displayName: string };
    pubKeyCredParams: { type: "public-key"; alg: number }[];
    timeout?: number;
    authenticatorSelection?: Record<string, unknown>;
    attestation?: string;
    excludeCredentials?: { type: "public-key"; id: string; transports?: string[] }[];
  };

  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge: bufferFromBase64Url(pk.challenge),
      rp: pk.rp,
      user: {
        id: bufferFromBase64Url(pk.user.id),
        name: pk.user.name,
        displayName: pk.user.displayName,
      },
      pubKeyCredParams: pk.pubKeyCredParams,
      timeout: pk.timeout ?? 60_000,
      authenticatorSelection: pk.authenticatorSelection,
      attestation: (pk.attestation as AttestationConveyancePreference) ?? "none",
      excludeCredentials: pk.excludeCredentials?.map((c) => ({
        type: c.type,
        id: bufferFromBase64Url(c.id),
        transports: c.transports as AuthenticatorTransport[] | undefined,
      })),
    },
  })) as PublicKeyCredential | null;

  if (!credential) throw new Error("ثبت کلید عبور لغو شد");

  const response = credential.response as AuthenticatorAttestationResponse;
  return {
    id: credential.id,
    rawId: bufferToBase64Url(credential.rawId),
    type: credential.type,
    response: {
      attestationObject: bufferToBase64Url(response.attestationObject),
      clientDataJSON: bufferToBase64Url(response.clientDataJSON),
      transports: response.getTransports?.(),
    },
  };
}

// ── conditional mediation (passkey autofill — no modal dialogs) ──
export async function isConditionalMediationAvailable(): Promise<boolean> {
  if (typeof window === "undefined" || !window.PublicKeyCredential) return false;
  try {
    const fn = (PublicKeyCredential as unknown as {
      isConditionalMediationAvailable?: () => Promise<boolean>;
    }).isConditionalMediationAvailable;
    return typeof fn === "function" ? await fn.call(PublicKeyCredential) : false;
  } catch {
    return false;
  }
}

/** همان authenticatePasskey ولی با mediation: conditional — برای پیشنهاد داخل input (بدون پنجرهٔ مودال) */
export async function authenticatePasskeyConditional(
  optionsJSON: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<WebAuthnAssertionResult> {
  const pk = optionsJSON as {
    challenge: string;
    rpId?: string;
    timeout?: number;
    allowCredentials?: { type: "public-key"; id: string; transports?: string[] }[];
    userVerification?: UserVerificationRequirement;
  };

  const credential = (await navigator.credentials.get({
    signal,
    mediation: "conditional",
    publicKey: {
      challenge: bufferFromBase64Url(pk.challenge),
      rpId: pk.rpId,
      timeout: pk.timeout ?? 300_000,
      allowCredentials: pk.allowCredentials?.map((c) => ({
        type: c.type,
        id: bufferFromBase64Url(c.id),
        transports: c.transports as AuthenticatorTransport[] | undefined,
      })),
      userVerification: pk.userVerification ?? "required",
    },
  })) as PublicKeyCredential | null;

  if (!credential) throw new Error("ورود با کلید عبور لغو شد");

  const response = credential.response as AuthenticatorAssertionResponse;
  return {
    id: credential.id,
    rawId: bufferToBase64Url(credential.rawId),
    type: credential.type,
    response: {
      authenticatorData: bufferToBase64Url(response.authenticatorData),
      clientDataJSON: bufferToBase64Url(response.clientDataJSON),
      signature: bufferToBase64Url(response.signature),
      userHandle: response.userHandle
        ? bufferToBase64Url(response.userHandle)
        : null,
    },
  };
}

// ── authentication (login with an existing passkey) ──────────────
export interface WebAuthnAssertionResult {
  id: string;
  rawId: string;
  type: string;
  response: {
    authenticatorData: string;
    clientDataJSON: string;
    signature: string;
    userHandle: string | null;
  };
}

export async function authenticatePasskey(
  optionsJSON: Record<string, unknown>,
): Promise<WebAuthnAssertionResult> {
  const pk = optionsJSON as {
    challenge: string;
    rpId?: string;
    timeout?: number;
    allowCredentials?: { type: "public-key"; id: string; transports?: string[] }[];
    userVerification?: UserVerificationRequirement;
  };

  // اگر پردهٔ اثر انگشت باز شده باشد (برخورد > ۱.۵ ثانیه) و بعد خطا بدهد،
  // یعنی کاربر خودش لغو کرده — نشانهٔ __dialogShown روی ارور می‌چسبد تا پیام گمراه‌کننده نیاید.
  const t0 = performance.now();
  let credential: PublicKeyCredential | null;
  try {
    credential = (await navigator.credentials.get({
      publicKey: {
        challenge: bufferFromBase64Url(pk.challenge),
        rpId: pk.rpId,
        timeout: pk.timeout ?? 60_000,
        allowCredentials: pk.allowCredentials?.map((c) => ({
          type: c.type,
          id: bufferFromBase64Url(c.id),
          transports: c.transports as AuthenticatorTransport[] | undefined,
        })),
        userVerification: pk.userVerification ?? "required",
      },
    })) as PublicKeyCredential | null;
  } catch (e) {
    if (e && typeof e === "object") {
      // پردهٔ احراز هویت باز شده و بعد بسته شده ⇒ لغو توسط کاربر (نه «کلیدی روی دستگاه نیست»)
      (e as { __userCancelled?: boolean }).__userCancelled = performance.now() - t0 > 1500;
    }
    throw e;
  }

  if (!credential) {
    const err = new Error("ورود با کلید عبور لغو شد");
    (err as Error & { __userCancelled?: boolean }).__userCancelled = true;
    throw err;
  }

  const response = credential.response as AuthenticatorAssertionResponse;
  return {
    id: credential.id,
    rawId: bufferToBase64Url(credential.rawId),
    type: credential.type,
    response: {
      authenticatorData: bufferToBase64Url(response.authenticatorData),
      clientDataJSON: bufferToBase64Url(response.clientDataJSON),
      signature: bufferToBase64Url(response.signature),
      userHandle: response.userHandle
        ? bufferToBase64Url(response.userHandle)
        : null,
    },
  };
}
