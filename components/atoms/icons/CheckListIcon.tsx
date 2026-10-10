import { Icon } from "@/components/atoms/Icon";

interface CheckListIconProps {
  className?: string;
}

/**
 * آیکون چک‌لیست (کلیپ‌بورد با تیک‌ها) — برای «چاپ لیست سفارشات»
 * @see svg-sprite.content.ts → symbol#check-list
 */
export function CheckListIcon({ className = "h-5 w-5 shrink-0" }: CheckListIconProps) {
  return <Icon name="check-list" className={className} />;
}
