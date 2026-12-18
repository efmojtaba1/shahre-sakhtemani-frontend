export type AdminUserAccountStatus = "active" | "inactive" | "banned";

export const ADMIN_USER_ACCOUNT_STATUSES: AdminUserAccountStatus[] = [
  "active",
  "inactive",
  "banned",
];

/**
 * بک‌اند وضعیت کاربر را عدد می‌پذیرد و می‌فرستد:
 * 0 = غیرفعال (inactive) · 1 = فعال (active) · 2 = مسدود (banned)
 */
export const ACCOUNT_STATUS_TO_API: Record<AdminUserAccountStatus, number> = {
  active: 1,
  inactive: 0,
  banned: 2,
};

export const ACCOUNT_STATUS_FROM_API: Record<number, AdminUserAccountStatus> = {
  0: "inactive",
  1: "active",
  2: "banned",
};

/** کلیدواژه‌های اضافی برای جستجوی وضعیت (علاوه بر برچسب محلی) */
export const ADMIN_USER_STATUS_SEARCH_ALIASES: Record<
  AdminUserAccountStatus,
  readonly string[]
> = {
  active: ["active"],
  inactive: ["inactive", "غیر فعال"],
  banned: ["banned", "ban", "بن", "بن کردن"],
};

export function accountStatusFromFlags(
  isActive: boolean,
  isBanned = false
): AdminUserAccountStatus {
  if (isBanned) return "banned";
  return isActive ? "active" : "inactive";
}

export function accountStatusToFlags(status: AdminUserAccountStatus): {
  isActive: boolean;
  isBanned: boolean;
} {
  switch (status) {
    case "active":
      return { isActive: true, isBanned: false };
    case "inactive":
      return { isActive: false, isBanned: false };
    case "banned":
      return { isActive: false, isBanned: true };
  }
}

export function adminUserAccountStatusLabel(
  status: AdminUserAccountStatus,
  t: (key: string) => string
): string {
  return t(`admin.userStatus.${status}`);
}

/** حساب با نقش admin یا super_admin — مدیر سیستم؛ وضعیت همیشه فعال */
export function isSystemAdminAccount(role: string): boolean {
  return role === "admin" || role === "super_admin";
}

/** مدیر ارشد و مدیر سیستم همیشه اول لیست کاربران (مدیر ارشد مقدم) */
export function sortAdminUsersSystemAdminFirst<T extends { role: string }>(
  users: T[]
): T[] {
  const rank = (role: string) =>
    role === "super_admin" ? 0 : isSystemAdminAccount(role) ? 1 : 2;
  return [...users].sort((a, b) => rank(a.role) - rank(b.role));
}

/**
 * اقدام‌های مجاز در جدول بر اساس وضعیت فعلی.
 *
 * `canManageSystemAdmin` یعنی کاربر جاری مدیر ارشد است: او می‌تواند وضعیت یک
 * «مدیر» را فعال/غیرفعال کند. رکورد مدیر ارشد همیشه خارج از دسترس می‌ماند
 * (بک‌اند با ۴۰۳ رد می‌کند) و مدیرِ غیرِ مدیر ارشد هم نمی‌تواند مدیر دیگری را
 * غیرفعال کند.
 */
export function availableUserStatusActions(
  current: AdminUserAccountStatus,
  role?: string,
  options?: { canManageSystemAdmin?: boolean }
): AdminUserAccountStatus[] {
  if (role && isSystemAdminAccount(role)) {
    if (options?.canManageSystemAdmin && role === "admin") {
      return current === "active" ? ["inactive"] : ["active"];
    }
    return current === "active" ? [] : ["active"];
  }

  switch (current) {
    case "active":
      return ["inactive", "banned"];
    case "inactive":
      return ["active", "banned"];
    case "banned":
      return ["active", "inactive"];
  }
}

/** برچسب دکمه عملیات (فعال / غیرفعال / بن کردن) */
export function adminUserStatusActionLabel(
  targetStatus: AdminUserAccountStatus,
  t: (key: string) => string
): string {
  switch (targetStatus) {
    case "active":
      return t("admin.userAction.activate");
    case "inactive":
      return t("admin.userAction.deactivate");
    case "banned":
      return t("admin.userAction.ban");
  }
}

export function normalizeAdminUser<T extends {
  is_active?: boolean;
  account_status?: AdminUserAccountStatus;
  is_banned?: boolean;
}>(
  user: T
): T & {
  account_status: AdminUserAccountStatus;
  is_active: boolean;
  role: string;
  role_label?: string;
} {
  const anyUser = user as Record<string, unknown>;
  // بک‌اند فیلد عددی status (0/1/2) و status_text می‌فرستد.
  const numericStatus = typeof anyUser.status === "number" ? anyUser.status : undefined;
  const account_status =
    user.account_status ??
    (numericStatus != null && ACCOUNT_STATUS_FROM_API[numericStatus]
      ? ACCOUNT_STATUS_FROM_API[numericStatus]
            : accountStatusFromFlags(user.is_active ?? false, user.is_banned ?? false));
  // بک‌اند first_name/last_name و roles[] می‌فرستد؛ پنل نام کامل و نقش را از
  // همین‌ها می‌سازد (برای ردیف‌هایی که فقط name/role دارند هم معکوس کار می‌کند).
  const first = anyUser.first_name as string | undefined;
  const last = anyUser.last_name as string | undefined;
  const roles = anyUser.roles as unknown;
  const roleEntries = Array.isArray(roles)
    ? roles
        .map((role) => {
          if (typeof role === "string") return { name: role };
          if (!role || typeof role !== "object") return null;
          const value = role as {
            name?: unknown;
            slug?: unknown;
            label?: unknown;
          };
          const name =
            typeof value.name === "string"
              ? value.name
              : typeof value.slug === "string"
                ? value.slug
                : "";
          return name
            ? {
                name,
                label:
                  typeof value.label === "string" && value.label.trim()
                    ? value.label.trim()
                    : undefined,
              }
            : null;
        })
        .filter((role): role is { name: string; label?: string } => role !== null)
    : [];
  const rolePriority: Record<string, number> = {
    super_admin: 0,
    admin: 1,
    supplier: 2,
    seller: 3,
    user: 4,
    customer: 4,
  };
  const normalizedRoleEntries = roleEntries.map((role) => ({
    ...role,
    normalizedName: role.name.trim().toLowerCase().replace(/[\s-]+/g, "_"),
  }));
  const prioritizedRole = normalizedRoleEntries
    .filter((role) =>
      Object.prototype.hasOwnProperty.call(rolePriority, role.normalizedName)
    )
    .sort(
      (a, b) =>
        rolePriority[a.normalizedName] - rolePriority[b.normalizedName]
    )[0];
  const firstRole = normalizedRoleEntries[0]?.normalizedName;
  const explicitRole =
    typeof anyUser.role === "string" && anyUser.role.trim()
      ? anyUser.role.trim().toLowerCase().replace(/[\s-]+/g, "_")
      : undefined;
  const role =
    prioritizedRole?.normalizedName ??
    explicitRole ??
    firstRole ??
    (anyUser.is_admin ? "admin" : "customer");
  const selectedRole = normalizedRoleEntries.find(
    (entry) => entry.normalizedName === role
  );
  const name =
    (anyUser.name as string | undefined) ??
    ([first ?? "", last ?? ""].filter(Boolean).join(" ").trim() ||
      (anyUser.phone as string | undefined) ||
      (anyUser.email as string | undefined) ||
      "");
  return {
    ...user,
    name,
    role,
    role_label: selectedRole?.label,
    account_status,
    is_active: account_status === "active",
  };
}
