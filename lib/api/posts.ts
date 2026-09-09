import {
  getPostBySlugMerged,
  listPostsMerged,
} from "@/lib/server/posts";
import type { MockPost } from "@/data/mock-posts";

/**
 * لیست مقالات وبلاگ — DB یا mock
 */
export async function listPosts(): Promise<MockPost[]> {
  return listPostsMerged();
}

/**
 * مقاله تکی
 */
export async function getPostBySlug(slug: string): Promise<MockPost | null> {
  return getPostBySlugMerged(slug);
}
