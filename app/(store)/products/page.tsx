import { type Product, type Paginated } from "@/lib/api/products";
import { serverApi } from "@/lib/api/server";
import { fetchFilterOptions } from "@/lib/api/filters";
import { fetchBanners } from "@/lib/api/banners";
import { API_BASE_URL } from "@/lib/api/client";
import { ProductCardHome } from "@/features/products/ProductCardHome";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ProductsFilter } from "./ProductsFilter";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Metadata } from "next";

/**
 * Products listing — real backend filters (routes/api.php ProductController::index):
 * search · category_id · brand_id · min_price · max_price · has_stock · sort · page.
 * Sidebar per Figma (282px) + grid.
 */
interface SP {
  search?: string;
  category_id?: string;
  brand_id?: string;
  min_price?: string;
  max_price?: string;
  has_stock?: string;
  sort?: string;
  page?: string;
}

const SORTS: [string, string][] = [
  ["", "جدیدترین"],
  ["cheapest", "ارزان‌ترین"],
  ["expensive", "گران‌ترین"],
  ["best_sale", "پرفروش‌ترین"],
];

function buildQuery(sp: SP, patch: Partial<SP>): string {
  const q = new URLSearchParams();
  Object.entries({ ...sp, ...patch }).forEach(([k, v]) => {
    if (v) q.set(k, String(v));
  });
  const s = q.toString();
  return `/products${s ? `?${s}` : ""}`;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SP>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const page = Number(sp.page ?? 1) || 1;
  const search = sp.search?.trim();
  const title = search
    ? `جستجوی «${search}» در مصالح ساختمانی`
    : "لیست محصولات | خرید عمده مصالح ساختمانی با قیمت کارخانه";
  return {
    title,
    description:
      "لیست کامل مصالح ساختمانی — سیمان، گچ، سفال، آجر، تایل و صدها کالای دیگر با قیمت روز و امکان خرید عمده از شهر ساختمانی",
    alternates: { canonical: page > 1 ? `/products?page=${page}` : "/products" },
    robots: page > 1 ? { index: false, follow: true } : undefined,
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;

  // لیست + گزینه‌های فیلتر هم‌زمان (قبلاً پشت‌سرهم بود → SSR دو برابر کند)
  const params = new URLSearchParams();
  Object.entries({
    search: sp.search,
    category_id: sp.category_id,
    brand_id: sp.brand_id,
    min_price: sp.min_price,
    max_price: sp.max_price,
    has_stock: sp.has_stock,
    sort: sp.sort,
    page: sp.page && Number(sp.page) > 1 ? sp.page : "1",
    per_page: "12",
  }).forEach(([k, v]) => {
    if (v) params.set(k, String(v));
  });

  const [data, filterOptions, sidebarBanners] = await Promise.all([
    serverApi<Paginated<Product>>(`/shop/products?${params.toString()}`, 120),
    fetchFilterOptions(API_BASE_URL).catch(() => null),
    fetchBanners("sidebar_top", 300),
  ]);

  const items = data?.data ?? [];
  const meta = data?.meta;
  const currentPage = meta?.current_page ?? 1;
  const lastPage = meta?.last_page ?? 1;

  return (
    <div className="min-h-dvh bg-surface-muted pb-16">
      <SiteHeader />
      <div className="md:mx-auto md:max-w-[1280px] px-4 py-4">
        {/* breadcrumb */}
        <nav className="mb-4 flex items-center gap-2 text-sm text-ink-secondary">
          <Link href="/" className="hover:text-brand">خانه</Link>
          <span>/</span>
          <span className="text-ink">محصولات</span>
          {sp.search && (
            <>
              <span>/</span>
              <span className="text-brand">جستجو: {sp.search}</span>
            </>
          )}
        </nav>

        <div className="flex gap-6">
          {/* filter sidebar — real filters */}
          <ProductsFilter
            sp={sp as Record<string, string | undefined>}
            options={filterOptions}
            sidebarBanners={sidebarBanners}
          />

          <div className="min-w-0 flex-1">
            {/* sort bar */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-[0_1px_4px_rgba(112,112,143,0.12)]">
              <span className="text-sm text-ink-secondary">
                {meta?.total != null ? (
                  <>
                    <span className="num font-bold text-ink">{meta.total}</span> کالا
                  </>
                ) : (
                  "محصولات"
                )}
              </span>
              <div className="flex items-center gap-1 text-sm">
                <span className="ml-1 text-xs text-ink-muted">ترتیب:</span>
                {SORTS.map(([value, label]) => (
                  <Link
                    key={value}
                    href={buildQuery(sp, { sort: value || undefined, page: undefined })}
                    className={`rounded-lg px-3 py-1.5 ${
                      (sp.sort ?? "") === value
                        ? "bg-field font-bold text-brand"
                        : "text-ink-secondary hover:text-brand"
                    }`}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>

            {/* grid */}
            {items.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
                {items.map((p) => (
                  <ProductCardHome key={p.id} product={p} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon="🔍"
                title="کالایی مطابق فیلترها پیدا نشد"
                description="فیلترها را تغییر دهید یا کالای موردنظر را استعلام کنید"
                action={
                  <div className="flex gap-2">
                    <Link href="/products" className="rounded-xl bg-field px-5 py-2.5 text-xs font-bold text-ink-secondary">
                      حذف فیلترها
                    </Link>
                    <Link href="/inquiry" className="rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">
                      استعلام قیمت
                    </Link>
                  </div>
                }
              />
            )}

            {/* pagination */}
            {lastPage > 1 && (
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {Array.from({ length: lastPage }).map((_, i) => (
                  <Link
                    key={i}
                    href={buildQuery(sp, { page: String(i + 1) })}
                    className={`num flex size-9 items-center justify-center rounded-lg text-sm ${
                      i + 1 === currentPage
                        ? "bg-brand font-bold text-white"
                        : "bg-white text-ink-secondary hover:bg-field"
                    }`}
                  >
                    {i + 1}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
