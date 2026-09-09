/** attributeId → valueId[] */
export type FixedAttributeValuesMap = Record<number, number[]>;

/**
 * نرمال‌سازی مقادیر ویژگی ثابت — پشتیبانی از فرمت قدیمی (تک مقدار)
 */
export function normalizeFixedAttributeValues(
  raw: Record<string | number, number | number[]> | undefined | null
): FixedAttributeValuesMap {
  if (!raw || typeof raw !== "object") return {};

  const out: FixedAttributeValuesMap = {};
  for (const [key, val] of Object.entries(raw)) {
    const attrId = Number(key);
    if (!Number.isFinite(attrId)) continue;

    if (Array.isArray(val)) {
      const ids = val.map(Number).filter((id) => Number.isFinite(id) && id > 0);
      if (ids.length) out[attrId] = ids;
      continue;
    }

    if (typeof val === "number" && val > 0) {
      out[attrId] = [val];
    }
  }

  return out;
}
