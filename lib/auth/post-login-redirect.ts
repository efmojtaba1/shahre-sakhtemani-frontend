import type { ProfileDto } from "@/types/profile";

/** آدرس پروفایل ناقص است و باید تکمیل شود */
export function isProfileIncomplete(
  profile: Pick<ProfileDto, "province" | "city" | "street_address">
): boolean {
  return !(
    profile.province?.trim() &&
    profile.city?.trim() &&
    profile.street_address?.trim()
  );
}

/** مسیر پیش‌فرض پس از ورود — خانه؛ فقط ثبت‌نام تازه → پروفایل */
export function resolvePostLoginPath(
  _profile: ProfileDto,
  options?: {
    requestedRedirect?: string | null;
    /** کاربر تازه‌ثبت‌نام‌شده برای تکمیل پروفایل */
    isNewRegistration?: boolean;
  }
): string {
  if (options?.isNewRegistration) return "/profile";

  const requested = options?.requestedRedirect?.trim();
  if (
    requested &&
    requested.startsWith("/") &&
    !requested.startsWith("//") &&
    !requested.startsWith("/\\") &&
    !requested.includes("\\") &&
    requested !== "/profile" &&
    !requested.startsWith("/auth")
  ) {
    return requested;
  }

  return "/";
}
