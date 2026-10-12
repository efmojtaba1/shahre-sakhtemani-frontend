interface IconProps {
  /** شناسه symbol در SvgSprite */
  name: string;
  className?: string;
  /**
   * viewBox اختصاصی — فقط وقتی آیکون در یک باکس غیرمربع (مثل h-6 w-auto)
   * رندر می‌شود لازم است تا مرورگر نسبت ابعاد واقعی را بشناسد.
   */
  viewBox?: string;
  /**
   * آینه‌ کردن آیکون در RTL — برای آیکون‌های جهت‌دار
   * (مثل list) که در فارسی/عربی باید معکوس شوند.
   */
  flipInRtl?: boolean;
}

/**
 * آیکون SVG از اسپرایت پروژه
 */
export function Icon({ name, className = "w-5 h-5", viewBox, flipInRtl = false }: IconProps) {
  return (
    <svg
      {...(viewBox ? { viewBox } : null)}
      className={flipInRtl ? `rtl:scale-x-[-1] ${className}` : className}
      aria-hidden
    >
      <use href={`#${name}`} />
    </svg>
  );
}
