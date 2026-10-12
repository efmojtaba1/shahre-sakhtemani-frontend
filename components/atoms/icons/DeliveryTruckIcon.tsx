import { Icon } from "@/components/atoms/Icon";

interface DeliveryTruckIconProps {
  className?: string;
}

/**
 * آیکون کامیون تحویل — برای «ارسال گروهی سفارشات»
 * @see svg-sprite.content.ts → symbol#delivery-truck
 */
export function DeliveryTruckIcon({ className = "h-5 w-5 shrink-0" }: DeliveryTruckIconProps) {
  return <Icon name="delivery-truck" className={className} viewBox="0 0 1083 729" />;
}
