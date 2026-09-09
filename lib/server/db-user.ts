import type { User as PrismaUser, UserRole as PrismaRole } from "@prisma/client";
import type { AuthUser } from "@/types/auth";
import type { UserRole } from "@/types/models";

export function prismaRoleToApp(role: PrismaRole): UserRole {
  return role as UserRole;
}

export function toAuthUser(user: PrismaUser): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    role: prismaRoleToApp(user.role),
    avatar: user.avatar,
  };
}
