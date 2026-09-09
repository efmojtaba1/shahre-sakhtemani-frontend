/** آیتم سبد خرید سمت کلاینت (localStorage) */
export interface CartLineItem {
  /** شناسه یکتا: productId + ویژگی‌های انتخاب‌شده */
  lineId: string;
  productId: number;
  slug: string;
  name: string;
  image: string;
  unitPrice: number;
  /** قیمت واحد قبل از تخفیف — برای محاسبه تخفیف در checkout */
  compareAtUnitPrice?: number;
  /** محصول در بازه فروش ویژه فعال — برای استثناء از کد تخفیف */
  inFlashSale?: boolean;
  quantity: number;
  /** برچسب ویژگی‌ها برای نمایش — مثال: «۲۵۰ گرم، آسیاب اسپرسو» */
  variantLabel?: string;
}
