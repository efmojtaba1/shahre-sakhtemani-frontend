import { MOCK_POSTS, getMockPostBySlug, type MockPost } from "@/data/mock-posts";
import { isDatabaseEnabled, prisma } from "@/lib/prisma";

function formatDate(d: Date | null | undefined): string {
  if (!d) return "—";
  return d.toISOString().slice(0, 10);
}

function rowToPost(row: {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string | null;
  author: string;
  coverImage: string | null;
  publishedAt: Date | null;
}): MockPost {
  const mock = getMockPostBySlug(row.slug);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt ?? mock?.excerpt ?? "",
    content: row.content ?? mock?.content ?? "",
    cover_image:
      row.coverImage ?? mock?.cover_image ?? "/images/blogs/blog-1.png",
    author: row.author,
    published_at: formatDate(row.publishedAt),
  };
}

export async function listPostsMerged(): Promise<MockPost[]> {
  if (!isDatabaseEnabled()) return MOCK_POSTS;

  try {
    const rows = await prisma.blogPost.findMany({
      where: { status: "published" },
      orderBy: { publishedAt: "desc" },
    });
    if (rows.length === 0) return MOCK_POSTS;
    return rows.map(rowToPost);
  } catch {
    return MOCK_POSTS;
  }
}

export async function getPostBySlugMerged(
  slug: string
): Promise<MockPost | null> {
  if (!isDatabaseEnabled()) return getMockPostBySlug(slug) ?? null;

  try {
    const row = await prisma.blogPost.findUnique({ where: { slug } });
    if (!row || row.status !== "published") {
      return getMockPostBySlug(slug) ?? null;
    }
    return rowToPost(row);
  } catch {
    return getMockPostBySlug(slug) ?? null;
  }
}
