import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  AUTH_SIGNED_OUT_COOKIE,
  SKIP_AUTH_CONTEXT_COOKIE,
} from "@/lib/auth/constants";
import { getServerToken } from "@/lib/auth/session";
import { MOCK_AUTH_USERS } from "@/data/mock-users";
import { resolveUserFromToken } from "@/lib/server/auth-service";
import type { AuthUser } from "@/types/auth";
import type { UserRole } from "@/types/models";

const SKIP_AUTH_BY_ROLE: Record<UserRole, AuthUser> = {
  customer: MOCK_AUTH_USERS[0],
  supplier: MOCK_AUTH_USERS[1],
  admin: MOCK_AUTH_USERS[2],
};

async function isSignedOutInSkipAuth(): Promise<boolean> {
  const store = await cookies();
  return store.get(AUTH_SIGNED_OUT_COOKIE)?.value === "1";
}

async function resolveSkipAuthUser(): Promise<AuthUser> {
  const store = await cookies();
  const contextRole = store.get(SKIP_AUTH_CONTEXT_COOKIE)
    ?.value as UserRole | undefined;
  if (contextRole && SKIP_AUTH_BY_ROLE[contextRole]) {
    return SKIP_AUTH_BY_ROLE[contextRole];
  }
  const envRole = process.env.SKIP_AUTH_ROLE as UserRole | undefined;
  if (envRole && SKIP_AUTH_BY_ROLE[envRole]) {
    return SKIP_AUTH_BY_ROLE[envRole];
  }
  return SKIP_AUTH_BY_ROLE.admin;
}

function isSkipAuth(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  return process.env.NEXT_PUBLIC_SKIP_AUTH === "true";
}

export async function requireAuth(): Promise<AuthUser | NextResponse> {
  if (isSkipAuth()) {
    if (await isSignedOutInSkipAuth()) {
      return NextResponse.json(
        { message: "احراز هویت نشده." },
        { status: 401 }
      );
    }
    return await resolveSkipAuthUser();
  }

  const token = await getServerToken();
  if (!token) {
    return NextResponse.json(
      { message: "احراز هویت نشده." },
      { status: 401 }
    );
  }

  const user = await resolveUserFromToken(token);
  if (!user) {
    return NextResponse.json(
      { message: "نشست نامعتبر است." },
      { status: 401 }
    );
  }

  return user;
}

export async function optionalAuth(): Promise<AuthUser | null> {
  if (isSkipAuth()) {
    if (await isSignedOutInSkipAuth()) return null;
    return await resolveSkipAuthUser();
  }

  const token = await getServerToken();
  if (!token) return null;
  return resolveUserFromToken(token);
}

export async function requireRole(
  roles: UserRole[]
): Promise<AuthUser | NextResponse> {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;

  if (!roles.includes(auth.role)) {
    return NextResponse.json(
      { message: "دسترسی غیرمجاز." },
      { status: 403 }
    );
  }

  return auth;
}
