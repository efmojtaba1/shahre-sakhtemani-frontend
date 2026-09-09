import type { MockAdminUser } from "@/data/mock-panel-data";
import {
  ADMIN_USER_STATUS_SEARCH_ALIASES,
  type AdminUserAccountStatus,
} from "@/lib/admin-user-status";

export type AdminUserStatusFilter = "all" | AdminUserAccountStatus;

export function filterAdminUsersByStatus(
  users: MockAdminUser[],
  statusFilter: AdminUserStatusFilter
): MockAdminUser[] {
  if (statusFilter === "all") return users;
  return users.filter((user) => user.account_status === statusFilter);
}

/** نرمال‌سازی متن جستجو (فاصله، ی/ي، ک/ك، نیم‌فاصله) */
export function normalizeAdminSearchText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\u200c/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\s+/g, " ");
}

function adminSearchTermMatchesQuery(term: string, query: string): boolean {
  const t = normalizeAdminSearchText(term);
  const q = normalizeAdminSearchText(query);
  if (!q) return false;
  if (t === q) return true;
  if (q.length >= 2 && t.startsWith(q)) return true;
  if (t.length >= 2 && q.startsWith(t)) return true;
  return false;
}

function statusSearchTerms(
  status: AdminUserAccountStatus,
  statusLabel?: (status: AdminUserAccountStatus) => string
): string[] {
  const label = statusLabel?.(status)?.trim();
  return [
    status,
    ...ADMIN_USER_STATUS_SEARCH_ALIASES[status],
    ...(label ? [label] : []),
  ];
}

function queryMatchesUserStatus(
  query: string,
  accountStatus: AdminUserAccountStatus,
  statusLabel?: (status: AdminUserAccountStatus) => string
): boolean {
  return statusSearchTerms(accountStatus, statusLabel).some((term) =>
    adminSearchTermMatchesQuery(term, query)
  );
}

export function filterAdminUsers(
  users: MockAdminUser[],
  query: string,
  /** برچسب نمایشی نقش (مثلاً «مشتری») — برای جستجوی فارسی/محلی */
  roleLabel?: (role: string) => string,
  statusLabel?: (status: MockAdminUser["account_status"]) => string
): MockAdminUser[] {
  const q = normalizeAdminSearchText(query);
  if (!q) return users;
  return users.filter((user) => {
    const localizedRole = roleLabel?.(user.role) ?? "";
    const generalHaystack = normalizeAdminSearchText(
      [user.name, user.email, user.role, localizedRole].filter(Boolean).join(" ")
    );
    if (generalHaystack.includes(q)) return true;
    return queryMatchesUserStatus(q, user.account_status, statusLabel);
  });
}
