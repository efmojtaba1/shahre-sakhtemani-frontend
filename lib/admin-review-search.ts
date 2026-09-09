import { filterCatalogBySearch } from "@/lib/admin-catalog-search";
import type { MockReview } from "@/data/mock-panel-data";

export type AdminReviewStatusFilter =
  | "all"
  | "pending"
  | "approved"
  | "rejected";

export function filterAdminReviewsByStatus(
  reviews: MockReview[],
  status: AdminReviewStatusFilter
): MockReview[] {
  if (status === "all") return reviews;
  return reviews.filter((r) => r.status === status);
}

export function filterAdminReviews(
  reviews: MockReview[],
  query: string
): MockReview[] {
  return filterCatalogBySearch(reviews, query, (r) =>
    [
      r.product_name,
      r.user_name,
      String(r.rating),
      r.comment ?? "",
      r.status,
    ].join(" ")
  );
}

export function filterAdminReviewsByProduct(
  reviews: MockReview[],
  productName: string | null
): MockReview[] {
  if (!productName) return reviews;
  const key = productName.trim();
  return reviews.filter((r) => r.product_name === key);
}

export function filterAdminReviewsByUser(
  reviews: MockReview[],
  userName: string | null
): MockReview[] {
  if (!userName) return reviews;
  const key = userName.trim();
  return reviews.filter((r) => r.user_name === key);
}

/** نظر مرجع (رد کلیک‌شده) اول لیست، بقیه جدیدترین اول */
export function sortReviewsWithAnchorFirst(
  reviews: MockReview[],
  anchorId: number
): MockReview[] {
  return [...reviews].sort((a, b) => {
    if (a.id === anchorId) return -1;
    if (b.id === anchorId) return 1;
    const dateCmp = (b.created_at ?? "").localeCompare(a.created_at ?? "");
    if (dateCmp !== 0) return dateCmp;
    return b.id - a.id;
  });
}
