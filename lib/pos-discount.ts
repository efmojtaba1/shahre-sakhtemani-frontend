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
