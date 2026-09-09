import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import {
  getRegisteredUser,
  setRegisteredUser,
} from "@/lib/server/registered-users";
import type { AuthUser } from "@/types/auth";

const profileMem = new Map<
  number,
  {
    name: string;
    last_name: string;
    national_id: string;
    email: string;
    mobile: string;
    province: string;
    city: string;
    street_address: string;
    postal_code: string;
  }
>();

export interface ProfileDto {
  name: string;
  last_name: string;
  national_id: string;
  email: string;
  mobile: string;
  province: string;
  city: string;
  street_address: string;
  postal_code: string;
}

function emptyAddress(): Pick<
  ProfileDto,
  "province" | "city" | "street_address" | "postal_code"
> {
  return {
    province: "",
    city: "",
    street_address: "",
    postal_code: "",
  };
}

export function profileFromUser(user: AuthUser): ProfileDto {
  return {
    name: user.name,
    last_name: "",
    national_id: "",
    email: user.email ?? "",
    mobile: user.mobile ?? "",
    ...emptyAddress(),
  };
}

function rowToDto(row: {
  name: string;
  lastName?: string | null;
  nationalId?: string | null;
  email: string | null;
  mobile: string | null;
  province: string | null;
  city: string | null;
  streetAddress: string | null;
  postalCode: string | null;
}): ProfileDto {
  return {
    name: row.name,
    last_name: row.lastName ?? "",
    national_id: row.nationalId ?? "",
    email: row.email ?? "",
    mobile: row.mobile ?? "",
    province: row.province ?? "",
    city: row.city ?? "",
    street_address: row.streetAddress ?? "",
    postal_code: row.postalCode ?? "",
  };
}

function enrichContactFromAuth(dto: ProfileDto, user: AuthUser): ProfileDto {
  return {
    ...dto,
    email: dto.email || user.email || "",
    mobile: dto.mobile || user.mobile || "",
  };
}

function mergeProfileMem(dto: ProfileDto, userId: number): ProfileDto {
  const mem = profileMem.get(userId);
  if (!mem) return dto;
  return {
    ...dto,
    name: dto.name || mem.name,
    last_name: dto.last_name || mem.last_name,
    national_id: dto.national_id || mem.national_id,
    province: dto.province || mem.province,
    city: dto.city || mem.city,
    street_address: dto.street_address || mem.street_address,
    postal_code: dto.postal_code || mem.postal_code,
  };
}

export async function getProfile(user: AuthUser): Promise<ProfileDto> {
  if (!isDatabaseEnabled()) {
    const base =
      profileMem.get(user.id) ?? profileFromUser(user);
    return enrichContactFromAuth(base, user);
  }

  const row = await prisma.user.findUnique({ where: { id: user.id } });
  if (!row) {
    const base =
      profileMem.get(user.id) ?? profileFromUser(user);
    return enrichContactFromAuth(base, user);
  }

  const dto = mergeProfileMem(rowToDto(row), user.id);
  return enrichContactFromAuth(dto, user);
}

function resolveProfileBase(
  userId: number,
  authUser?: AuthUser
): ProfileDto {
  return (
    profileMem.get(userId) ??
    (authUser
      ? profileFromUser(authUser)
      : profileFromUser({
          id: userId,
          name: "",
          email: null,
          mobile: null,
          role: "customer",
          avatar: null,
        }))
  );
}

function applyProfilePatch(prev: ProfileDto, data: Partial<ProfileDto>): ProfileDto {
  return {
    name: data.name !== undefined ? data.name.trim() : prev.name,
    last_name:
      data.last_name !== undefined ? data.last_name.trim() : prev.last_name,
    national_id:
      data.national_id !== undefined
        ? data.national_id.trim()
        : prev.national_id,
    email: data.email !== undefined ? data.email.trim() : prev.email,
    mobile: data.mobile !== undefined ? data.mobile.trim() : prev.mobile,
    province: data.province !== undefined ? data.province.trim() : prev.province,
    city: data.city !== undefined ? data.city.trim() : prev.city,
    street_address:
      data.street_address !== undefined
        ? data.street_address.trim()
        : prev.street_address,
    postal_code:
      data.postal_code !== undefined
        ? data.postal_code.trim()
        : prev.postal_code,
  };
}

function persistProfileMemory(
  userId: number,
  next: ProfileDto,
  data: Partial<ProfileDto>
) {
  profileMem.set(userId, next);
  const registered = getRegisteredUser(userId);
  if (registered) {
    setRegisteredUser({
      ...registered,
      ...(data.name !== undefined ? { name: next.name } : {}),
      ...(data.email !== undefined ? { email: next.email || null } : {}),
      ...(data.mobile !== undefined ? { mobile: next.mobile || null } : {}),
    });
  }
}

export async function updateProfile(
  userId: number,
  data: Partial<ProfileDto>,
  authUser?: AuthUser
): Promise<ProfileDto> {
  if (!isDatabaseEnabled()) {
    const prev = resolveProfileBase(userId, authUser);
    const next = applyProfilePatch(prev, data);
    persistProfileMemory(userId, next, data);
    return next;
  }

  const current = await prisma.user.findUnique({ where: { id: userId } });
  if (!current) {
    const prev = resolveProfileBase(userId, authUser);
    const next = applyProfilePatch(prev, data);
    persistProfileMemory(userId, next, data);
    return next;
  }

  try {
    const row = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.last_name !== undefined
          ? { lastName: data.last_name.trim() || null }
          : {}),
        ...(data.national_id !== undefined
          ? { nationalId: data.national_id.trim() || null }
          : {}),
        ...(data.email !== undefined
          ? { email: data.email.trim() || null }
          : {}),
        ...(data.mobile !== undefined
          ? { mobile: data.mobile.trim() || null }
          : {}),
        ...(data.province !== undefined
          ? { province: data.province.trim() || null }
          : {}),
        ...(data.city !== undefined ? { city: data.city.trim() || null } : {}),
        ...(data.street_address !== undefined
          ? { streetAddress: data.street_address.trim() || null }
          : {}),
        ...(data.postal_code !== undefined
          ? { postalCode: data.postal_code.trim() || null }
          : {}),
      },
    });

    const next = enrichContactFromAuth(
      rowToDto(row),
      authUser ?? {
        id: userId,
        name: row.name,
        email: row.email,
        mobile: row.mobile,
        role: "customer",
        avatar: row.avatar,
      }
    );
    profileMem.set(userId, next);
    return next;
  } catch (error) {
    console.error("profile_update_failed", error);
    throw error instanceof Error
      ? error
      : new Error("خطا در ذخیره پروفایل");
  }
}
