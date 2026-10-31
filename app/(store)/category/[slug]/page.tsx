import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { serverApi, serverApiDetailed } from "@/lib/api/server";
import { type Product, type Paginated } from "@/lib/api/products";
import { ProductCardHome } from "@/features/products/ProductCardHome";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { breadcrumbJsonLd, JsonLd, SITE_NAME } from "@/lib/seo";

/**
 * صفحهٔ دسته‌بندی واقعی — URL تمیز /category/[slug] با متای اختصاصی.
 * اسلاگ‌ها چندزبانه‌اند (category_translations)؛ Next 16 پارامتر را
 * percent-encoded می‌دهد پس برای تطبیق decode می‌کنیم.
 * محصولاتِ همهٔ فرزندان دسته هم شامل می‌شوند (category_ids از درخت).
 */

export const revalidate = 300;

interface CatFlat {
  id: number;
  name?: string;
  slug?: string;
  description?: string | null;
  parent_id?: number | null;
}
interface CatNode {
  id: number;
  name?: string;
  slug?: string;
  children?: CatNode[];
}

const getCategories = cache(async () => {
  const [flatRes, treeRes] = await Promise.all([
    serverApiDetailed<{ data?: CatFlat[] }>("/shop/categories", 600),
    serverApiDetailed<{ data?: CatNode[] }>("/shop/categories/tree", 600),
  ]);
  const flat = flatRes.kind === "ok" ? (flatRes.data?.data ?? []) : [];
  const tree = treeRes.kind === "ok" ? (treeRes.data?.data ?? []) : [];
  // خطای گذرای شبکه/۵xx ≠ «دسته‌بندی ناموجود» — پرچم جدا تا صفحه throw کند
  // و ISR نسخه‌ی سالم قبلی را نگه دارد (notFound اینجا ۴۰۴ دائمی می‌ساخت).
  const errored = flatRes.kind === "error" || treeRes.kind === "error";
  return { flat, tree, errored };
});

function collectIds(node: CatNode, ids: number[]): void {
  ids.push(node.id);
  for (const child of node.children ?? []) collectIds(child, ids);
}

const getCategoryBySlug = cache(async (rawSlug: string) => {
  const { flat, tree, errored } = await getCategories();
  if (errored) throw new Error("[category] backend unavailable");
  let slug = rawSlug;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    /* اسلاگ از قبل decode شده */
  }
  const cat = flat.find(
    (c) => c.slug === slug || c.slug === rawSlug || c.name === slug,
  );
  if (!cat) return null;

  const ids: number[] = [];
  const walk = (nodes: CatNode[]): boolean => {
    for (const node of nodes) {
      if (node.id === cat.id) {
        collectIds(node, ids);
        return true;
      }
      if (walk(node.children ?? [])) return true;
    }
    return false;
  };
  walk(tree);
  return { cat, ids: ids.length ? ids : [cat.id] };
});

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const { flat, errored } = await getCategories();
  // بیلد مستقل از دسترسی لحظه‌ای بک‌اند — در خطا همه on-demand می‌شوند
  if (errored) return [];
  return flat
    .filter((c) => c.slug)
    .map((c) => ({ slug: c.slug as string }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const found = await getCategoryBySlug(slug);
  if (!found) return { title: "دسته‌بندی" };
  const name = found.cat.name ?? "دسته‌بندی";
  const description =
    found.cat.description?.slice(0, 300) ??
    `خرید عمده ${name} با قیمت کارخانه — انواع ${name} از تأمین‌کنندگان معتبر در ${SITE_NAME} با ارسال سریع`;
  return {
    title: `خرید ${name} با قیمت کارخانه`,
    description,
    alternates: { canonical: `/category/${slug}` },
    openGraph: { title: `خرید ${name} با قیمت کارخانه`, description, type: "website" },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const found = await getCategoryBySlug(slug);
  if (!found) notFound();

  const { cat, ids } = found;
  const name = cat.name ?? "دسته‌بندی";

  const [data] = await Promise.all([
    serverApi<Paginated<Product>>(
      `/shop/products?category_ids=${ids.join(",")}&per_page=12`,
      120,
    ),
  ]);
  const items = data?.data ?? [];
  const total = data?.meta?.total ?? items.length;

  return (
    <div className="min-h-dvh bg-surface-muted pb-16">
      <SiteHeader />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "خانه", href: "/" },
          { name: "دسته‌بندی‌ها", href: "/products" },
          { name, href: `/category/${slug}` },
        ])}
      />

      <div className="mx-auto max-w-[1280px] px-4 py-4">
        {/* breadcrumb chips */}
        <nav className="flex flex-wrap items-center gap-2 py-2 text-xs md:text-sm">
          {[
            { label: "خانه", href: "/" },
            { label: "محصولات", href: "/products" },
            { label: name, href: `/category/${slug}` },
          ].map((c, i, arr) => (
            <span key={c.label} className="flex items-center gap-2">
              <Link
                href={c.href}
                className={`rounded-full px-4 py-1.5 ${
                  i === arr.length - 1
                    ? "bg-field font-bold text-brand"
                    : "bg-white text-ink-secondary shadow-sm"
                }`}
              >
                {c.label}
              </Link>
              {i < arr.length - 1 && <span className="text-ink-faint">›</span>}
            </span>
          ))}
        </nav>

        <header className="py-4">
          <h1 className="text-xl font-bold text-ink-secondary md:text-2xl">
            خرید {name} با قیمت کارخانه
          </h1>
          {cat.description && (
            <p className="mt-2 max-w-3xl text-sm leading-7 text-ink-secondary">
              {cat.description}
            </p>
          )}
          <p className="mt-2 text-xs text-ink-muted">
            {total > 0 ? `${total} کالا در این دسته‌بندی` : ""}
          </p>
        </header>

        {items.length ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
            {items.map((p) => (
              <ProductCardHome key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="هنوز کالایی در این دسته‌بندی ثبت نشده"
            description="به‌زودی محصولات این دسته اضافه می‌شوند — از استعلام قیمت می‌توانید استفاده کنید."
            action={
              <Link
                href="/inquiry"
                className="inline-block rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
              >
                استعلام قیمت
              </Link>
            }
          />
        )}

        {total > items.length && (
          <div className="mt-6 text-center">
            <Link
              href={`/products?category_ids=${ids.join(",")}`}
              className="inline-block rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
            >
              مشاهده همهٔ {total} کالا
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
