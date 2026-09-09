export type PendingRegistration = {
  kind: "mobile" | "email";
  mobile?: string;
  email?: string;
  password: string;
  expiresAt: number;
};

export type PendingPasswordReset = {
  email: string;
  expiresAt: number;
};

const REG_TTL_MS = 15 * 60 * 1000;
const RESET_TTL_MS = 5 * 60 * 1000;

const pendingRegistrations = new Map<string, PendingRegistration>();
const pendingPasswordResets = new Map<string, PendingPasswordReset>();

function normalizeKey(value: string): string {
  return value.trim().toLowerCase();
}

export function setPendingRegistration(
  key: string,
  data: Omit<PendingRegistration, "expiresAt">
): void {
  pendingRegistrations.set(normalizeKey(key), {
    ...data,
    expiresAt: Date.now() + REG_TTL_MS,
  });
}

export function getPendingRegistration(
  key: string
): PendingRegistration | null {
  const entry = pendingRegistrations.get(normalizeKey(key));
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    pendingRegistrations.delete(normalizeKey(key));
    return null;
  }
  return entry;
}

export function clearPendingRegistration(key: string): void {
  pendingRegistrations.delete(normalizeKey(key));
}

export function setPendingPasswordReset(email: string): void {
  const normalized = normalizeKey(email);
  pendingPasswordResets.set(normalized, {
    email: normalized,
    expiresAt: Date.now() + RESET_TTL_MS,
  });
}

export function getPendingPasswordReset(
  email: string
): PendingPasswordReset | null {
  const normalized = normalizeKey(email);
  const entry = pendingPasswordResets.get(normalized);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    pendingPasswordResets.delete(normalized);
    return null;
  }
  return entry;
}

export function clearPendingPasswordReset(email: string): void {
  pendingPasswordResets.delete(normalizeKey(email));
}
