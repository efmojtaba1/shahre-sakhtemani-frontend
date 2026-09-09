import { listCategoriesTree } from "@/lib/server/admin-panel";
import type { Category } from "@/types/models";

/**
 * درخت دسته‌بندی
 */
export async function getCategoriesTree(): Promise<Category[]> {
  return listCategoriesTree();
}
