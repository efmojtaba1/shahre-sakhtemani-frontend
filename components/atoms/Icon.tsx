interface IconProps {
  /** شناسه symbol در SvgSprite */
  name: string;
  className?: string;
  /**
   * آینه‌ کردن آیکون در RTL — برای آیکون‌های جهت‌دار
   * (مثل list) که در فارسی/عربی باید معکوس شوند.
   */
  flipInRtl?: boolean;
}

/**
 * آیکون SVG از اسپرایت پروژه
 */
export function Icon({ name, className = "w-5 h-5", flipInRtl = false }: IconProps) {
  return (
    <svg
      className={flipInRtl ? `rtl:scale-x-[-1] ${className}` : className}
      aria-hidden
    >
      <use href={`#${name}`} />
    </svg>
  );
}
