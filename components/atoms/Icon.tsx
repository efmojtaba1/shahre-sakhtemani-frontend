interface IconProps {
  /** شناسه symbol در SvgSprite */
  name: string;
  className?: string;
}

/**
 * آیکون SVG از اسپرایت پروژه
 */
export function Icon({ name, className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} aria-hidden>
      <use href={`#${name}`} />
    </svg>
  );
}
