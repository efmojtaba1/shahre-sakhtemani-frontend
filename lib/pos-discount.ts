/**
 * قواعد تخفيف فروش حضوري (POS).
 *
 * واحد رند كردن مبلغ تخفيف عمدا همان واحد رند كردن «مبلغ قابل پرداخت» است
 * (`AdminPosPanel` -> Math.round(final / 1000) * 1000): صندوق دار با اسكناس و
 * سكه ي زير هزار تومان كار نمي كند، پس تخفيف رند با مبلغ نهايي هم خوان مي ماند
 * و اختلاف رندينگ روي فاكتور باقي نمي ماند.
 */
export const POS_DISCOUNT_ROUND_TO = 1000;

/**
 * مبلغ تخفيف را به نزديك ترين هزارگان مي رند و در بازه ي [0, rowTotal] نگه مي دارد.
 *
 * اگر رند كردن مبلغ را صفر كند (جمع رديف كوچك تر از هزار تومان) يا از جمع رديف
 * بيشتر شود، به همان مبلغ/سقف برمي گرديم تا تخفيف واقعي از بين نرود.
 */
export function roundPosDiscountAmount(amount: number, rowTotal: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const cap = Math.max(0, Math.round(rowTotal));
  if (cap <= 0) return 0;

  const rounded = Math.round(amount / POS_DISCOUNT_ROUND_TO) * POS_DISCOUNT_ROUND_TO;
  const safe = rounded > 0 && rounded <= cap ? rounded : Math.min(Math.round(amount), cap);
  return Math.min(Math.max(safe, 0), cap);
}

/**
 * درصد -> مبلغ معادل، رند شده.
 */
export function percentToPosDiscount(percent: number, rowTotal: number): number {
  const pct = Math.min(Math.max(Number.isFinite(percent) ? percent : 0, 0), 100);
  return roundPosDiscountAmount((pct / 100) * rowTotal, rowTotal);
}

/**
 * مبلغ -> درصد معادل، با درصد رند (صحیح).
 *
 * رند کردن مبلغ تخفیف به هزارگان، درصد را از حالت رند خارج می‌کند
 * (۱۰۰۰ تومان روی ۱۴٬۳۰۰ تومان می‌شود ۶٫۹۹٪، و ۸۶٬۰۰۰ روی ۱٬۲۳۴٬۵۶۷ می‌شود
 * ۶٫۹۷٪). وقتی نوع تخفیف به درصدی برمی‌گردد، درصد صحیحِ نزدیک اعمال می‌شود
 * تا درصد فاکتور عدد تمیزی مثل ۷٪ باشد نه ۶٫۹۷٪.
 *
 * ⚠️ گردش کامل (درصد -> مبلغ -> درصد) پایدار نیست و **این تقصیر این تابع نیست**:
 * خودِ رند کردن مبلغ به هزارگان حداکثر ۵۰۰ تومان خطا دارد، و روی ردیف‌های کوچک
 * این خطا در درصد بزرگ می‌شود (روی ردیف ۷٬۰۰۰ تومانی تا ۷ واحد درصد). روی
 * ردیف‌های واقعی (چند صد هزار تومان) خطا زیر ۰٫۱ واحد درصد است.
 * اگر لازم شد درصد اصلی دقیقاً حفظ شود، باید درصد منبع ذخیره شود، نه بازمحاسبه.
 *
 * استثنا: تخفیف کوچکی که گرد کردن درصد را صفر می‌کند (مثلاً ۰٫۱۷٪) رند نمی‌شود؛
 * صفر شدن درصد یعنی از بین رفتن تخفیف، و بالا بردن اجباری به ۱٪ تخفیف را چند
 * برابر می‌کند. در این حالت درصد خام برگردانده می‌شود.
 */
export function amountToPosPercent(amount: number, rowTotal: number): number {
  if (!Number.isFinite(amount) || !Number.isFinite(rowTotal)) return 0;
  if (amount <= 0 || rowTotal <= 0) return 0;

  const raw = Math.min((amount / rowTotal) * 100, 100);
  const rounded = Math.min(Math.round(raw), 100);
  if (rounded === 0) return raw;
  return rounded;
}
