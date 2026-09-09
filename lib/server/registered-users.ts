import type { AuthUser } from "@/types/auth";

const registeredUsers = new Map<number, AuthUser>();

export function getRegisteredUser(userId: number): AuthUser | undefined {
  return registeredUsers.get(userId);
}

export function setRegisteredUser(user: AuthUser): void {
  registeredUsers.set(user.id, user);
}

export function listRegisteredUsers(): Iterable<AuthUser> {
  return registeredUsers.values();
}

export function syncRegisteredUserContact(
  userId: number,
  fields: Partial<Pick<AuthUser, "name" | "email" | "mobile">>
): void {
  const existing = registeredUsers.get(userId);
  if (!existing) return;
  registeredUsers.set(userId, { ...existing, ...fields });
}
