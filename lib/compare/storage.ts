export const COMPARE_STORAGE_KEY = "golden-coffee-compare";
export const MAX_COMPARE_ITEMS = 3;

export function loadCompareSlugs(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is string => typeof s === "string").slice(0, MAX_COMPARE_ITEMS);
  } catch {
    return [];
  }
}

export function saveCompareSlugs(slugs: string[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(
    COMPARE_STORAGE_KEY,
    JSON.stringify(slugs.slice(0, MAX_COMPARE_ITEMS))
  );
}
