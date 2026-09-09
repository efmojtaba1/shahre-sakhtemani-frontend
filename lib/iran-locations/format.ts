const ADDRESS_PART_SEPARATOR = "،";

/** ساخت آدرس یک‌خطی برای ذخیره در سفارش */
export function formatShippingAddress(parts: {
  province?: string;
  city?: string;
  address?: string;
}): string {
  return [parts.province?.trim(), parts.city?.trim(), parts.address?.trim()]
    .filter(Boolean)
    .join(`${ADDRESS_PART_SEPARATOR} `);
}

/** استخراج استان و شهر از آدرس ذخیره‌شده سفارش */
export function parseShippingAddress(address?: string | null): {
  province: string;
  city: string;
} {
  const empty = "—";
  if (!address?.trim()) return { province: empty, city: empty };

  const parts = address
    .split(ADDRESS_PART_SEPARATOR)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) return { province: empty, city: empty };
  if (parts.length < 3) {
    return { province: parts[0]!, city: empty };
  }

  return { province: parts[0]!, city: parts[1]! };
}
