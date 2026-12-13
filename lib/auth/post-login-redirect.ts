/**
 * هویت کاربر برای تصمیم مسیر بعد از ورود.
 *
 * منبع پرچم، `UserResource` بک‌اند است (`profile_completed`)، ولی اگر پاسخ
 * قدیمی بود از وجود نام و نام‌خانوادگی نتیجه‌گیری می‌شود.
 */
export interface PostLoginIdentity {
  first_name?: string | null;
  last_name?: string | null;
  profile_completed?: boolean;
}

/** مسیر فرم تکمیل اجباری پروفایل */
export const PROFILE_COMPLETION_PATH = "/profile/complete";

/** آیا نام و نام‌خانوادگی ناقص است و فرم تکمیل لازم است؟ */
export function isProfileIncomplete(identity: PostLoginIdentity): boolean {
  if (typeof identity.profile_completed === "boolean") {
    return !identity.profile_completed;
  }
  return !(identity.first_name?.trim() && identity.last_name?.trim());
}

/** فقط مسیر داخلی امن (بدون //، \\، /auth و خود فرم تکمیل برای جلوگیری از حلقه) */
export function sanitizeRedirect(requested?: string | null): string | null {
  const target = requested?.trim();
  if (
    target &&
    target.startsWith("/") &&
    !target.startsWith("//") &&
    !target.startsWith("/\\") &&
    !target.includes("\\") &&
    !target.startsWith("/auth") &&
    !target.startsWith(PROFILE_COMPLETION_PATH)
  ) {
    return target;
  }
  return null;
}

/** آدرس فرم تکمیل با حفظ مقصد اولیه */
export function buildProfileCompletionPath(redirect?: string | null): string {
  const target = sanitizeRedirect(redirect);
  return target
    ? `${PROFILE_COMPLETION_PATH}?redirect=${encodeURIComponent(target)}`
    : PROFILE_COMPLETION_PATH;
}

/**
 * مسیر پیش‌فرض پس از ورود: اگر پروفایل ناقص است اول فرم تکمیل،
 * وگرنه مقصد درخواستی یا خانه.
 */
export function resolvePostLoginPath(
  identity: PostLoginIdentity | null | undefined,
  options?: { requestedRedirect?: string | null }
): string {
  const requested = sanitizeRedirect(options?.requestedRedirect);
  if (identity && isProfileIncomplete(identity)) {
    return buildProfileCompletionPath(requested);
  }
  return requested ?? "/";
}
