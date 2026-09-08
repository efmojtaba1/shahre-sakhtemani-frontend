import { api } from "./client";

/** Cart & order endpoints per API doc (POST /cart/add, GET /cart, POST /orders) */

export interface CartItem {
  id: number;
  product: { id: number; slug: string; title: string; image?: string };
  qty: number;
  unit_price: number;
  final_price: number;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
}

export const cartApi = {
  get: () => api.get<Cart>("/cart").then((r) => r.data),
  add: (data: { product_id: number; qty: number }) =>
    api.post<Cart>("/cart/add", data).then((r) => r.data),
  remove: (itemId: number) =>
    api.delete<Cart>(`/cart/items/${itemId}`).then((r) => r.data),
  updateQty: (itemId: number, qty: number) =>
    api.put<Cart>(`/cart/items/${itemId}`, { qty }).then((r) => r.data),

  checkout: (data: { address_id: number; payment_method: string }) =>
    api.post<{ order_id: number }>("/user/checkout", data).then((r) => r.data),
};
