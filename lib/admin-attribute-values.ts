export function normalizeAttributeValue(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

export function isDuplicateAttributeValue(
  values: { id: number; value: string }[],
  text: string,
  excludeId?: number
): boolean {
  const normalized = normalizeAttributeValue(text);
  if (!normalized) return false;
  return values.some(
    (v) => v.id !== excludeId && normalizeAttributeValue(v.value) === normalized
  );
}
