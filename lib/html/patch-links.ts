/**
 * جایگزینی لینک‌های # در HTML مهاجرت‌شده با مسیرهای Next.js
 */
export function patchHtmlLinks(html: string): string {
  return (
    html
      .replace(/href="#"\>صفحه اصلی/g, 'href="/">صفحه اصلی')
      .replace(/href="#"\>فروشگاه</g, 'href="/products">فروشگاه</')
      .replace(/href="#"\>قهوه ویژه/g, 'href="/products">قهوه ویژه')
      .replace(/href="#"\>ویژه در سطح جهانی/g, 'href="/products">ویژه در سطح جهانی')
      .replace(/href="#"\>قهوه درجه یک/g, 'href="/products">قهوه درجه یک')
      .replace(/href="#"\>ترکیبات تجاری/g, 'href="/products">ترکیبات تجاری')
      .replace(/href="#"\>کپسول قهوه/g, 'href="/products">کپسول قهوه')
      .replace(/href="#"\>قهوه زینو برزیلی/g, 'href="/products">قهوه زینو برزیلی')
      .replace(/href="#"\>دیکشنری/g, 'href="/categories">دیکشنری')
      .replace(/href="#"\>بلاگ/g, 'href="/posts">بلاگ')
      .replace(/href="#"\>درباره ما/g, 'href="/about">درباره ما')
      .replace(/href="#"\>تماس با ما/g, 'href="/contact">تماس با ما')
      .replace(
        /class="flex items-center text-orange-300" href="#"/g,
        'class="flex items-center text-orange-300" href="/cart"'
      )
      .replace(
        /<a class="cursor-pointer text-white bg-teal-600/g,
        '<a href="/checkout" class="cursor-pointer text-white bg-teal-600'
      )
      .replace(
        /<a class=" flex items-center justify-center  cursor-pointer/g,
        '<a href="/checkout" class=" flex items-center justify-center  cursor-pointer'
      )
      .replace(/href="#"\>\s*ورود \| ثبت نام/g, 'href="/auth/login">ورود | ثبت نام')
      .replace(/href="#"\>\s*حساب کاربری/g, 'href="/profile">حساب کاربری')
      .replace(/href="#"\>\s*سفارشات من/g, 'href="/orders">سفارشات من')
      .replace(/href="#"\>\s*لیست پیامها/g, 'href="/tickets">لیست پیامها')
      .replace(/href="#"\>\s*اطلاعات کاربری/g, 'href="/profile">اطلاعات کاربری')
      .replace(/href="#"\>\s*سبد خرید/g, 'href="/cart">سبد خرید')
      .replace(/href="#"\>مشاهده همه محصولات/g, 'href="/products">مشاهده همه محصولات')
      .replace(/href="#"\>ارتباط با ما/g, 'href="/contact">ارتباط با ما')
      .replace(/href="#"\>ثبت سفارش/g, 'href="/checkout">ثبت سفارش')
      .replace(
        /<img alt="cofee logo" src="\/images\/app-logo.png"\/>/,
        '<a href="/"><img alt="cofee logo" src="/images/app-logo.png"/></a>'
      )
  );
}
