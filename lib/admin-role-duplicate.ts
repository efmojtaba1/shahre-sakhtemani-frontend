import { slugify } from "@/lib/slugify";

function normalizeRoleLabel(label: string): string {
  return label.trim().toLocaleLowerCase("fa");
}

/** آیا نقشی با همین عنوان یا شناسهٔ slug شده وجود دارد؟
 *  `excludeId` نقشی در حال ویرایش است و باید از بررسی تکراری بودن مستثنی شود. */
export function isDuplicateAdminRoleLabel(
  roles: readonly { id: number; label: string; name: string }[],
  label: string,
  excludeId?: number
): boolean {
  const trimmed = label.trim();
  if (!trimmed) return false;
  const normalized = normalizeRoleLabel(trimmed);
  const slug = slugify(trimmed, "role");
  return roles.some(
    (r) =>
      r.id !== excludeId &&
      (normalizeRoleLabel(r.label) === normalized || r.name === slug)
  );
}
