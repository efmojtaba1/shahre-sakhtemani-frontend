import type { Category } from "@/types/models";

export function filterActiveCategoryTree(nodes: Category[]): Category[] {
  return nodes
    .filter((n) => n.is_active)
    .map((n) => ({
      ...n,
      children: n.children?.length
        ? filterActiveCategoryTree(n.children)
        : undefined,
    }));
}

export function categoryProductsHref(slug: string): string {
  return `/products?category=${encodeURIComponent(slug)}`;
}

/** همهٔ فرزندان (تمام سطوح) یک دسته — برای مگامنو */
export function flattenCategoryDescendants(category: Category): Category[] {
  const result: Category[] = [];

  function walk(nodes: Category[]) {
    for (const node of nodes) {
      result.push(node);
      walk(node.children ?? []);
    }
  }

  walk(category.children ?? []);
  return result;
}
