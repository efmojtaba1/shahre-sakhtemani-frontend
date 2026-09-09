import { slugify } from "@/lib/slugify";

function normalizeRoleLabel(label: string): string {
  return label.trim().toLocaleLowerCase("fa");
}

/** آیا نقشی با همین عنوان یا شناسهٔ slug شده وجود دارد؟ */
export function isDuplicateAdminRoleLabel(
  roles: readonly { label: string; name: string }[],
  label: string
): boolean {
  const trimmed = label.trim();
  if (!trimmed) return false;
  const normalized = normalizeRoleLabel(trimmed);
  const slug = slugify(trimmed, "role");
  return roles.some(
    (r) =>
      normalizeRoleLabel(r.label) === normalized || r.name === slug
  );
}
