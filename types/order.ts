import type { OrderStatus } from "./models";

export interface OrderListRow {
  id: number;
  order_number: string;
  status: OrderStatus;
  total: number;
  created_at: string;
  tracking_code?: string;
}

export interface OrderDetailDto extends OrderListRow {
  items: {
    id: number;
    product_id: number;
    name: string;
    quantity: number;
    unit_price: number;
  }[];
  shipping_method?: string | null;
  shipping_fee?: number;
  recipient_name?: string | null;
  recipient_mobile?: string | null;
  shipping_address?: string | null;
  shipping_province?: string | null;
  shipping_city?: string | null;
}

export interface CheckoutItemInput {
  product_id: number;
  quantity: number;
  unit_price?: number;
  product_name?: string;
  compare_at_unit_price?: number;
  in_flash_sale?: boolean;
}

export interface CheckoutBody {
  full_name?: string;
  mobile?: string;
  province?: string;
  city?: string;
  address?: string;
  postal_code?: string;
  shipping_method?: string;
  coupon_code?: string;
  items?: CheckoutItemInput[];
}
