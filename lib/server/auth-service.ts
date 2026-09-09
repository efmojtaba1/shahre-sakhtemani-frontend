import bcrypt from "bcryptjs";
import { MOCK_AUTH_USERS, MOCK_PASSWORDS } from "@/data/mock-users";
import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { sendOtp, verifyOtpCode } from "@/lib/server/otp";
import {
  clearPendingPasswordReset,
  clearPendingRegistration,
  getPendingPasswordReset,
  getPendingRegistration,
  setPendingPasswordReset,
  setPendingRegistration,
} from "@/lib/server/pending-registration";
import { toAuthUser } from "@/lib/server/db-user";
import {
  listRegisteredUsers,
  setRegisteredUser,
  getRegisteredUser,
} from "@/lib/server/registered-users";
import type { AuthUser } from "@/types/auth";

export { syncRegisteredUserContact } from "@/lib/server/registered-users";

const TOKEN_PREFIX = "gc_";

export function createSessionToken(userId: number): string {
  return `${TOKEN_PREFIX}${userId}_${Date.now().toString(36)}`;
}

export function parseUserIdFromToken(token: string): number | null {
  if (!token.startsWith(TOKEN_PREFIX)) return null;
  const idPart = token.slice(TOKEN_PREFIX.length).split("_")[0];
  const id = Number(idPart);
  return Number.isFinite(id) ? id : null;
}

function findMockUserById(id: number): AuthUser | null {
  return (
    MOCK_AUTH_USERS.find((u) => u.id === id) ??
    getRegisteredUser(id) ??
    null
  );
}

/**
 * بازیابی کاربر از توکن — DB یا mock
 */
export async function resolveUserFromToken(
  token: string
): Promise<AuthUser | null> {
  const id = parseUserIdFromToken(token);
  if (id == null) return null;

  if (isDatabaseEnabled()) {
    const user = await prisma.user.findUnique({ where: { id } });
    return user && user.isActive && !user.isBanned ? toAuthUser(user) : null;
  }

  return findMockUserById(id);
}

/**
 * ثبت کاربر جدید
 */
export async function registerUser(input: {
  name: string;
  email?: string | null;
  password?: string;
  mobile?: string | null;
}): Promise<AuthUser> {
  const email = input.email?.trim().toLowerCase() || null;
  const password = input.password ?? "password123";

  if (isDatabaseEnabled()) {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name: input.name.trim(),
        email,
        mobile: input.mobile ?? null,
        passwordHash,
        role: "customer",
      },
    });
    return toAuthUser(user);
  }

  const user: AuthUser = {
    id: Date.now(),
    name: input.name,
    email,
    mobile: input.mobile ?? null,
    role: "customer",
    avatar: null,
  };
  setRegisteredUser(user);
  if (email) MOCK_PASSWORDS[email] = password;
  return user;
}

/**
 * لاگین ایمیل/رمز
 */
export async function loginWithEmail(
  email: string,
  password: string
): Promise<AuthUser | null> {
  const normalized = email.trim().toLowerCase();

  if (isDatabaseEnabled()) {
    const user = await prisma.user.findUnique({ where: { email: normalized } });
    if (!user?.isActive || user.isBanned) return null;
    const ok = await bcrypt.compare(password, user.passwordHash);
    return ok ? toAuthUser(user) : null;
  }

  const expected = MOCK_PASSWORDS[normalized];
  if (!expected || expected !== password) return null;
  return (
    MOCK_AUTH_USERS.find((u) => u.email?.toLowerCase() === normalized) ?? null
  );
}

export async function findUserByMobile(
  mobile: string
): Promise<AuthUser | null> {
  const normalized = mobile.trim();
  if (!normalized) return null;

  if (isDatabaseEnabled()) {
    const user = await prisma.user.findFirst({ where: { mobile: normalized } });
    return user?.isActive && !user.isBanned ? toAuthUser(user) : null;
  }

  return (
    MOCK_AUTH_USERS.find((u) => u.mobile === normalized) ??
    [...listRegisteredUsers()].find((u) => u.mobile === normalized) ??
    null
  );
}

export async function findUserByEmail(
  email: string
): Promise<AuthUser | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;

  if (isDatabaseEnabled()) {
    const user = await prisma.user.findUnique({ where: { email: normalized } });
    return user?.isActive && !user.isBanned ? toAuthUser(user) : null;
  }

  return (
    MOCK_AUTH_USERS.find((u) => u.email?.toLowerCase() === normalized) ??
    [...listRegisteredUsers()].find(
      (u) => u.email?.toLowerCase() === normalized
    ) ??
    null
  );
}

function defaultNameForMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, "");
  return `کاربر ${digits.slice(-4) || mobile}`;
}

export type OtpLoginResult = {
  user: AuthUser;
  isNewRegistration: boolean;
};

/**
 * تأیید OTP — ورود یا تکمیل ثبت‌نام
 */
export async function verifyOtpAndLogin(input: {
  mobile?: string;
  email?: string;
  code: string;
}): Promise<OtpLoginResult | null> {
  const mobile = input.mobile?.trim();
  const email = input.email?.trim().toLowerCase();
  const target = mobile ?? email ?? "";
  if (!target || !(await verifyOtpCode(target, input.code))) return null;

  const pending = getPendingRegistration(target);
  if (pending) {
    const user = await registerUser({
      name:
        pending.kind === "mobile" && pending.mobile
          ? defaultNameForMobile(pending.mobile)
          : pending.email?.split("@")[0] ?? "کاربر جدید",
      email: pending.email ?? null,
      mobile: pending.mobile ?? null,
      password: pending.password,
    });
    clearPendingRegistration(target);
    return { user, isNewRegistration: true };
  }

  if (mobile) {
    const user = await findUserByMobile(mobile);
    return user ? { user, isNewRegistration: false } : null;
  }

  if (email) {
    const user = await findUserByEmail(email);
    return user ? { user, isNewRegistration: false } : null;
  }

  return null;
}

/** @deprecated از verifyOtpAndLogin استفاده کنید */
export async function verifyOtpLogin(
  mobile: string | undefined,
  email: string | undefined,
  code: string
): Promise<AuthUser | null> {
  const result = await verifyOtpAndLogin({ mobile, email, code });
  return result?.user ?? null;
}

export async function requestMobileLoginOtp(
  mobile: string,
  password?: string
): Promise<{ isNewUser: boolean; message: string }> {
  const normalized = mobile.trim();
  if (!normalized) throw new Error("mobile_required");

  const existing = await findUserByMobile(normalized);
  if (existing) {
    const result = await sendOtp(normalized, "login_mobile");
    if (!result.sent) throw new Error("otp_send_failed");
    return { isNewUser: false, message: result.message };
  }

  const pwd =
    password?.trim() ||
    `otp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

  setPendingRegistration(normalized, {
    kind: "mobile",
    mobile: normalized,
    password: pwd,
  });

  const result = await sendOtp(normalized, "login_mobile");
  if (!result.sent) throw new Error("otp_send_failed");
  return { isNewUser: true, message: result.message };
}

export async function requestEmailRegistrationOtp(
  email: string,
  password: string
): Promise<{ message: string }> {
  const normalized = email.trim().toLowerCase();
  const pwd = password.trim();
  if (!normalized || !pwd) throw new Error("email_required");

  if (await findUserByEmail(normalized)) throw new Error("email_taken");

  setPendingRegistration(normalized, {
    kind: "email",
    email: normalized,
    password: pwd,
  });

  const result = await sendOtp(normalized, "register");
  if (!result.sent) throw new Error("otp_send_failed");
  return { message: result.message };
}

export async function resendRegistrationOtp(
  target: string
): Promise<{ message: string }> {
  const normalized = target.trim().toLowerCase();
  if (!normalized) throw new Error("mobile_required");

  const pending = getPendingRegistration(normalized);
  if (!pending) throw new Error("pending_expired");

  const otpTarget = pending.mobile ?? pending.email ?? normalized;
  const flow = pending.kind === "mobile" ? "login_mobile" : "register";
  const result = await sendOtp(otpTarget, flow);
  if (!result.sent) throw new Error("otp_send_failed");
  return { message: result.message };
}

export async function requestPasswordResetOtp(
  email: string
): Promise<{ message: string }> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) throw new Error("email_required");

  const user = await findUserByEmail(normalized);
  if (!user) throw new Error("email_not_found");

  setPendingPasswordReset(normalized);
  const result = await sendOtp(normalized, "password_reset");
  if (!result.sent) throw new Error("otp_send_failed");
  return { message: result.message };
}

export async function resetPasswordWithOtp(input: {
  email: string;
  code: string;
  password: string;
}): Promise<boolean> {
  const normalized = input.email.trim().toLowerCase();
  const password = input.password.trim();
  if (!normalized || !password) return false;

  if (!(await verifyOtpCode(normalized, input.code))) return false;
  if (!getPendingPasswordReset(normalized)) return false;

  if (isDatabaseEnabled()) {
    const user = await prisma.user.findUnique({ where: { email: normalized } });
    if (!user) return false;
    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });
  } else {
    MOCK_PASSWORDS[normalized] = password;
  }

  clearPendingPasswordReset(normalized);
  return true;
}

/**
 * ورود یا ثبت‌نام با Google — DB یا mock
 */
export type GoogleLoginResult = {
  user: AuthUser;
  isNewUser: boolean;
};

export async function loginWithGoogle(profile: {
  email: string;
  name: string;
  picture?: string | null;
}): Promise<GoogleLoginResult | null> {
  const email = profile.email.trim().toLowerCase();

  if (isDatabaseEnabled()) {
    let user = await prisma.user.findUnique({ where: { email } });
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const passwordHash = await bcrypt.hash(
        `google_${Date.now()}_${Math.random()}`,
        10
      );
      user = await prisma.user.create({
        data: {
          name: profile.name.trim(),
          email,
          passwordHash,
          avatar: profile.picture ?? null,
          role: "customer",
        },
      });
    } else if (profile.picture && !user.avatar) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { avatar: profile.picture },
      });
    }

    return user.isActive && !user.isBanned
      ? { user: toAuthUser(user), isNewUser }
      : null;
  }

  const existing =
    MOCK_AUTH_USERS.find((u) => u.email?.toLowerCase() === email) ??
    [...listRegisteredUsers()].find((u) => u.email?.toLowerCase() === email);

  if (existing) {
    if (profile.picture && !existing.avatar) {
      existing.avatar = profile.picture;
    }
    return { user: existing, isNewUser: false };
  }

  const user: AuthUser = {
    id: Date.now(),
    name: profile.name,
    email,
    mobile: null,
    role: "customer",
    avatar: profile.picture ?? null,
  };
  setRegisteredUser(user);
  return { user, isNewUser: true };
}
