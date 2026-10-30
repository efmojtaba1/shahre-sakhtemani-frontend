"use client";

import { useMemo, useState } from "react";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminReviewReplyComposer } from "@/components/molecules/admin/AdminReviewReplyComposer";
import { ProductReviewCard } from "@/components/molecules/ProductReviewCard";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { useLocale } from "@/components/providers/LocaleProvider";
import { AdminReviewActions } from "@/components/molecules/admin/AdminReviewActions";
import { mockReviewToProductReview } from "@/lib/admin-review-display";
import { sortReviewsWithAnchorFirst } from "@/lib/admin-review-search";
import { ADMIN_PANEL_FADE_OVERLAY_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import type { MockReview } from "@/data/mock-panel-data";

export type AdminReviewDetailMode = "product" | "user";

interface AdminReviewDetailPanelProps {
  mode: AdminReviewDetailMode;
  anchor: MockReview;
  reviews: MockReview[];
  onBack: () => void;
  /** باز کردن فرم پاسخ برای نظر مشخص (مثلاً از جدول لیست) */
  initialReplyComposeId?: number | null;
}

export function AdminReviewDetailPanel({
  mode,
  anchor,
  reviews,
  onBack,
  initialReplyComposeId = null,
}: AdminReviewDetailPanelProps) {
  const { t } = useLocale();
  const [replyComposeId, setReplyComposeId] = useState<number | null>(
    initialReplyComposeId
  );

  // ریست فرم پاسخ وقتی anchor یا مقدار اولیهٔ prop عوض می‌شود —
  // الگوی «تنظیم state هنگام رندر» (به‌جای setState همگام داخل effect)
  const [prevSync, setPrevSync] = useState({
    composeId: initialReplyComposeId,
    anchorId: anchor.id,
  });
  if (
    prevSync.composeId !== initialReplyComposeId ||
    prevSync.anchorId !== anchor.id
  ) {
    setPrevSync({ composeId: initialReplyComposeId, anchorId: anchor.id });
    setReplyComposeId(initialReplyComposeId);
  }

  const scopedReviews = useMemo(() => {
    const filtered =
      mode === "product"
        ? reviews.filter((r) => r.product_name === anchor.product_name)
        : reviews.filter((r) => r.user_name === anchor.user_name);
    return sortReviewsWithAnchorFirst(filtered, anchor.id);
  }, [reviews, mode, anchor.id, anchor.product_name, anchor.user_name]);

  const anchorReview =
    scopedReviews.find((r) => r.id === anchor.id) ?? anchor;

  const title =
    mode === "product"
      ? t("admin.reviewsPanel.productDetailTitle", {
          product: anchor.product_name,
        })
      : t("admin.reviewsPanel.userDetailTitle", { user: anchor.user_name });

  return (
    <div className={`${ADMIN_PANEL_FADE_OVERLAY_CLASS} gap-2`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {title}
        </h2>
        <button
          type="button"
          onClick={onBack}
          className={ADMIN_SECONDARY_ACTION_CLASS}
        >
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>

      <AdminListWithScrollbarRail
        contentKey={`review-detail-${mode}-${anchor.id}-${scopedReviews.length}`}
      >
        <div className="px-4 py-3 sm:px-5 sm:py-4">
        {scopedReviews.length > 0 ? (
          scopedReviews.map((review) => {
            const productReview = mockReviewToProductReview(review);
            const isAnchor = review.id === anchorReview.id;

            const isComposingReply = replyComposeId === review.id;

            return (
              <ProductReviewCard
                key={review.id}
                review={productReview}
                compact
                hideShopReply={isComposingReply}
                fullWidth
                productNameLabel={
                  mode === "user" ? review.product_name : undefined
                }
                ratingAside={<StatusBadge status={review.status} />}
                bubbleFooter={
                  <AdminReviewActions
                    review={review}
                    inBubble
                    replyActive={isComposingReply}
                    onReplyClick={() =>
                      setReplyComposeId((current) =>
                        current === review.id ? null : review.id
                      )
                    }
                    onDeleted={isAnchor ? onBack : undefined}
                  />
                }
                belowUserBubble={
                  isComposingReply ? (
                    <AdminReviewReplyComposer
                      review={review}
                      onClose={() => setReplyComposeId(null)}
                      onSuccess={() => setReplyComposeId(null)}
                    />
                  ) : null
                }
              />
            );
          })
        ) : (
          <p className="py-10 text-center text-sm font-dana text-gray-500">
            {t("common.noData")}
          </p>
        )}
        </div>
      </AdminListWithScrollbarRail>
    </div>
  );
}
