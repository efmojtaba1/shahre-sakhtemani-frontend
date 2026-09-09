/**
 * پاسخ‌های استاندارد REST API داخلی
 */

/** متادیتای صفحه‌بندی */
export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

/** لینک‌های صفحه‌بندی */
export interface PaginationLinks {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
}

/** پاسخ صفحه‌بندی‌شده */
export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
  links: PaginationLinks;
}

/** پاسخ تک‌آیتمی */
export interface ApiResponse<T> {
  data: T;
  message?: string;
}

/** پاسخ خطا */
export interface ApiErrorResponse {
  message: string;
  errors?: Record<string, string[]>;
}

/** آمار داشبورد ادمین */
export interface AdminDashboardData {
  users: number;
  products_total: number;
  orders_today: number;
  withdrawals_pending: number;
}
