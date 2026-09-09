import type { MockReview } from "@/data/mock-panel-data";
import type { ProductReview } from "@/types/models";

/** تبدیل نظر پنل ادمین به شکل نمایش صفحه محصول */
export function mockReviewToProductReview(review: MockReview): ProductReview {
  return {
    id: review.id,
    product_id: review.product_id ?? 0,
    user_id: 0,
    rating: review.rating,
    comment: review.comment?.trim() || "—",
    created_at: review.created_at ?? new Date().toISOString().slice(0, 10),
    user: { id: 0, name: review.user_name, avatar: null },
    admin_reply: review.admin_reply ?? null,
  };
}
