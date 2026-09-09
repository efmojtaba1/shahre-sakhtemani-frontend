/** نام نمایشی پروفایل — نام + نام خانوادگی */
export function profileFullName(profile: {
  name?: string | null;
  last_name?: string | null;
}): string {
  return [profile.name, profile.last_name].filter(Boolean).join(" ").trim();
}

/** تفکیک «نام و نام خانوادگی» برای ذخیره در DB */
export function splitProfileFullName(full: string): {
  name: string;
  last_name: string;
} {
  const trimmed = full.trim();
  if (!trimmed) return { name: "", last_name: "" };
  const parts = trimmed.split(/\s+/);
  return {
    name: parts[0] ?? "",
    last_name: parts.slice(1).join(" "),
  };
}
