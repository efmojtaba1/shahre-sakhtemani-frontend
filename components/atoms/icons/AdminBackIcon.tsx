interface AdminBackIconProps {
  className?: string;
}

/** آیکون بازگشت به لیست/فرم قبلی در پنل ادمین */
export function AdminBackIcon({ className = "h-4 w-4 shrink-0" }: AdminBackIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3"
      />
    </svg>
  );
}
