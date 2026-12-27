import { queryFetch } from "./fetcher";

/**
 * چند صفحه‌ای بودن پاسخ لاراول: Resource::collection یا paginate ساده.
 * ساختارها یکسان نیستند (`meta.last_page`، `last_page` یا داخل `data`)،
 * پس همه حالت‌ها پوشش داده می‌شود.
 */
type PaginatedPayload = {
  data?: unknown;
  meta?: { last_page?: number };
  last_page?: number;
};

function rowsOf<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];

  const data = (payload as PaginatedPayload | null)?.data;
  if (Array.isArray(data)) return data as T[];

  const nested = (data as { data?: unknown } | null)?.data;
  if (Array.isArray(nested)) return nested as T[];

  return [];
}

function lastPageOf(payload: unknown): number {
  if (Array.isArray(payload) || payload == null) return 1;

  const p = payload as PaginatedPayload;
  const data = p.data as
    | { last_page?: number; meta?: { last_page?: number } }
    | undefined;

  return p.meta?.last_page ?? p.last_page ?? data?.meta?.last_page ?? data?.last_page ?? 1;
}

/**
 * گرفتن همه ردیف‌های یک اندپوینت صفحه‌بندی‌شده.
 *
 * لیست‌های پنل ادمین در فرانت فیلتر/جستجوی سمت کلاینت دارند و باید کامل باشند؛
 * وگرنه فقط صفحه اول (پیش‌فرض ۱۵ ردیف) دیده می‌شود.
 */
export async function fetchAllPages<T>(
  path: string,
  { perPage = 200, signal }: { perPage?: number; signal?: AbortSignal } = {}
): Promise<T[]> {
  const sep = path.includes("?") ? "&" : "?";
  const rows: T[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const payload = await queryFetch<unknown>(
      `${path}${sep}per_page=${perPage}&page=${page}`,
      { signal }
    );
    rows.push(...rowsOf<T>(payload));
    lastPage = Math.min(lastPageOf(payload), 100);
    page += 1;
  } while (page <= lastPage);

  return rows;
}
