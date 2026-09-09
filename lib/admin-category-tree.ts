import type { Category } from "@/types/models";

export function categoryDisplayName(cat: Category): string {
  return cat.translations?.[0]?.name ?? cat.slug;
}

/** نام‌هایی که بیش از یک دسته دارند (برای تمایز در لیست ادمین) */
export function collectDuplicateCategoryNames(tree: Category[]): Set<string> {
  const counts = new Map<string, number>();

  function walk(nodes: Category[]) {
    for (const cat of nodes) {
      const name = categoryDisplayName(cat);
      counts.set(name, (counts.get(name) ?? 0) + 1);
      walk(cat.children ?? []);
    }
  }

  walk(tree);
  return new Set(
    [...counts.entries()].filter(([, count]) => count > 1).map(([name]) => name)
  );
}

export function categoryAdminListLabel(
  cat: Category,
  duplicateNames: Set<string>
): string {
  const name = categoryDisplayName(cat);
  if (!duplicateNames.has(name)) return name;
  return `${name} · ${cat.slug}`;
}

export function findCategoryInTree(
  tree: Category[],
  id: number
): Category | undefined {
  for (const cat of tree) {
    if (cat.id === id) return cat;
    const found = findCategoryInTree(cat.children ?? [], id);
    if (found) return found;
  }
  return undefined;
}

export function getCategoryPath(tree: Category[], id: number): Category[] {
  function walk(nodes: Category[], trail: Category[]): Category[] | null {
    for (const cat of nodes) {
      const next = [...trail, cat];
      if (cat.id === id) return next;
      const found = walk(cat.children ?? [], next);
      if (found) return found;
    }
    return null;
  }
  return walk(tree, []) ?? [];
}

export function collectCategoryDescendantIds(cat: Category): number[] {
  const ids: number[] = [];

  function walk(node: Category) {
    for (const child of node.children ?? []) {
      ids.push(child.id);
      walk(child);
    }
  }

  walk(cat);
  return ids;
}

/** گزینه‌های دسته والد برای ویرایش — بدون خود دسته و زیرمجموعه‌هایش */
export function parentOptionsForCategoryEdit(
  tree: Category[],
  categoryId: number,
  rootLabel: string
): { id: number; name: string }[] {
  const category = findCategoryInTree(tree, categoryId);
  const excluded = new Set<number>([categoryId]);
  if (category) {
    for (const id of collectCategoryDescendantIds(category)) {
      excluded.add(id);
    }
  }

  const flat = flattenCategoryOptions(tree);
  return [
    { id: 0, name: rootLabel },
    ...flat
      .filter((row) => !excluded.has(row.id))
      .map((row) => ({ id: row.id, name: row.name })),
  ];
}

export function flattenCategoryOptions(
  tree: Category[],
  depth = 0
): { id: number; name: string; depth: number }[] {
  return tree.flatMap((cat) => {
    const prefix = depth > 0 ? `${"— ".repeat(depth)}` : "";
    const row = {
      id: cat.id,
      name: `${prefix}${categoryDisplayName(cat)}`,
      depth,
    };
    const children = flattenCategoryOptions(cat.children ?? [], depth + 1);
    return [row, ...children];
  });
}

export type CategorySearchRow = {
  cat: Category;
  path: Category[];
  depth: number;
};

export function collectCategoriesWithPath(tree: Category[]): CategorySearchRow[] {
  const rows: CategorySearchRow[] = [];

  function walk(nodes: Category[], trail: Category[], depth: number) {
    for (const cat of nodes) {
      const path = [...trail, cat];
      rows.push({ cat, path, depth });
      walk(cat.children ?? [], path, depth + 1);
    }
  }

  walk(tree, [], 0);
  return rows;
}

export function filterCategoriesByQuery(
  rows: CategorySearchRow[],
  query: string
): CategorySearchRow[] {
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(({ cat, path }) => {
    const name = categoryDisplayName(cat).toLowerCase();
    const pathText = path.map(categoryDisplayName).join(" ").toLowerCase();
    return name.includes(q) || pathText.includes(q);
  });
}

function sortCategoryNodes(nodes: Category[]): Category[] {
  nodes.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  for (const node of nodes) {
    if (node.children?.length) {
      sortCategoryNodes(node.children);
    }
  }
  return nodes;
}

/** جایگزینی یک دسته در درخت پس از ویرایش (کش React Query) */
export function patchCategoryInTree(tree: Category[], updated: Category): Category[] {
  let found = false;

  function walk(nodes: Category[]): Category[] {
    return nodes.map((node) => {
      if (node.id === updated.id) {
        found = true;
        return {
          ...updated,
          children: updated.children ?? node.children,
        };
      }
      if (node.children?.length) {
        return { ...node, children: walk(node.children) };
      }
      return node;
    });
  }

  const next = walk(tree);
  return found ? next : tree;
}

export function buildCategoryTreeFromRows(
  rows: {
    id: number;
    parentId: number | null;
    slug: string;
    image: string | null;
    sortOrder: number;
    isActive: boolean;
    nameFa: string;
  }[]
): Category[] {
  const byId = new Map<number, Category>();

  for (const row of rows) {
    byId.set(row.id, {
      id: row.id,
      parent_id: row.parentId,
      slug: row.slug,
      image: row.image,
      sort_order: row.sortOrder,
      is_active: row.isActive,
      translations: [{ locale: "fa", name: row.nameFa, slug: row.slug }],
      children: [],
    });
  }

  const roots: Category[] = [];

  for (const row of rows) {
    const node = byId.get(row.id);
    if (!node) continue;
    if (row.parentId == null) {
      roots.push(node);
      continue;
    }
    const parent = byId.get(row.parentId);
    if (parent) {
      parent.children = parent.children ?? [];
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return sortCategoryNodes(roots);
}
