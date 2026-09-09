import { Icon } from "@/components/atoms/Icon";

interface AdminPrintIconProps {
  className?: string;
}

/** آیکون چاپ لیست در پنل ادمین */
export function AdminPrintIcon({ className = "h-5 w-5 shrink-0" }: AdminPrintIconProps) {
  return <Icon name="printer" className={className} />;
}
