/** ترکیب تاریخ (ISO روز) و ساعت HH:mm */
export function combineDiscountCodeDateTime(date: string, time: string): string {
  const day = date.trim();
  if (!day) return "";
  const clock = time.trim() || "00:00";
  const match = clock.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return `${day}T00:00:00`;
  const hours = match[1].padStart(2, "0");
  const minutes = match[2];
  return `${day}T${hours}:${minutes}:00`;
}

export function splitDiscountCodeDateTime(iso: string): {
  date: string;
  time: string;
} {
  if (!iso.trim()) return { date: "", time: "00:00" };

  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return { date: iso, time: "00:00" };
  }

  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    const date = iso.slice(0, 10);
    const timePart = iso.includes("T") ? iso.slice(11, 16) : "00:00";
    return { date, time: timePart || "00:00" };
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`,
    time: `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`,
  };
}

export function parseDiscountCodeInstant(
  iso: string,
  boundary: "start" | "end"
): Date {
  if (!iso.trim()) return new Date(Number.NaN);

  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const d = new Date(iso);
    if (boundary === "end") {
      d.setHours(23, 59, 59, 999);
    } else {
      d.setHours(0, 0, 0, 0);
    }
    return d;
  }

  const d = new Date(iso);
  return d;
}

export function compareDiscountCodeRange(
  startsAt: string,
  endsAt: string
): number {
  const starts = parseDiscountCodeInstant(startsAt, "start").getTime();
  const ends = parseDiscountCodeInstant(endsAt, "end").getTime();
  if (Number.isNaN(starts) || Number.isNaN(ends)) return 0;
  if (starts > ends) return 1;
  if (starts < ends) return -1;
  return 0;
}
