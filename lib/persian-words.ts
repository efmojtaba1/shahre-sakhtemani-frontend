/**
 * تبدیل عدد به حروف فارسی — برای نمایش «مبلغ به حروف» در مودال شارژ کیف پول.
 * supports 0 .. 999,999,999,999
 */

const ONES = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه",
  "ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شونزده", "هفده", "هجده", "نوزده"];
const TENS = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
const HUNDREDS = ["", "صد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
const SCALES = ["", "هزار", "میلیون", "میلیارد"];

function threeDigitsToWords(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) parts.push(HUNDREDS[h]);
  if (rest) {
    if (rest < 20) parts.push(ONES[rest]);
    else {
      const t = Math.floor(rest / 10);
      const o = rest % 10;
      parts.push(o ? `${TENS[t]} و ${ONES[o]}` : TENS[t]);
    }
  }
  return parts.join(" و ");
}

/** عدد صحیح → حروف فارسی (بدون واحد) */
export function numberToPersianWords(value: number): string | null {
  if (!Number.isFinite(value) || value < 0) return null;
  const n = Math.round(value);
  if (n === 0) return "صفر";

  const groups: number[] = [];
  let x = n;
  while (x > 0) {
    groups.push(x % 1000);
    x = Math.floor(x / 1000);
  }
  if (groups.length > 4) return null; // بالای میلیارد پشتیبانی نمی‌شود

  const words: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (!g) continue;
    const w = threeDigitsToWords(g);
    words.push(SCALES[i] ? `${w} ${SCALES[i]}` : w);
  }
  return words.join(" و ");
}
