import type { MockAdminOrder } from "@/data/mock-panel-data";

export interface AdminOrderItem {
  name: string;
  slug?: string;
  quantity: number;
  unit_price: number;
  /** نام تامین‌کنندهٔ قلم — از مسیر shipment قلم */
  supplier_name?: string | null;
}

export interface AdminSupplierShipmentItem {
  name: string;
  variation_name?: string | null;
  quantity: number;
  unit_price: number;
  /** سهم هزینه ارسال این قلم از بستهٔ تامین‌کننده */
  shipping_amount?: number | null;
}

export interface AdminSupplierShipmentStatus {
  supplier_id: number;
  shipment_id?: number | null;
  supplier_name: string;
  status: string;
  tracking_code?: string | null;
  items?: AdminSupplierShipmentItem[];
  /** سهم هزینه ارسال این تامین‌کننده (جمع اقلامش؛ برای سفارش‌های قدیمی از تقسیم ارسال کل) */
  shipping_amount?: number;
}

export interface AdminOrderDetail extends MockAdminOrder {
  items?: AdminOrderItem[];
  /** جمع اقلام قبل از تخفیف (total_items_amount) */
  subtotal?: number;
  discount_amount?: number;
  shipping_amount?: number;
  /** مبلغ مالیات ثبت‌شده روی سفارش (orders.tax_amount) */
  tax_amount?: number;
  shipping_address?: string | null;
  shipping_province?: string | null;
  shipping_city?: string | null;
  customer_mobile?: string | null;
  recipient_name?: string | null;
  recipient_mobile?: string | null;
  tracking_code?: string | null;
  delivery_confirmation_code?: string | null;
  /** بازهٔ تحویل انتخاب‌شده در چک‌اوت: 09-12 | 12-17 | any */
  delivery_slot?: string | null;
  /** طبقهٔ مقصد، آسانسور و نحوهٔ تحویل (door = درب منزل، downstairs = مشتری پایین می‌آید) */
  shipping_floor?: number | null;
  shipping_has_elevator?: boolean | null;
  shipping_handover?: string | null;
  /** نام روش ارسال (ShippingMethod->translate('fa')->name) */
  shipping_method?: string | null;
  supplier_shipments?: AdminSupplierShipmentStatus[];
}
