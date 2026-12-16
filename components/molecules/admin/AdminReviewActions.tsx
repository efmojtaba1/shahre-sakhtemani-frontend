"use client";

import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useDeleteReview,
  useUpdateReviewStatus,
} from "@/hooks/queries/use-admin-reviews";
import { ADMIN_REVIEW_BUBBLE_ACTION_BTN } from "@/lib/admin-review-bubble-styles";
import {
  ADMIN_ACTION_DELETE_TEXT,
  ADMIN_ACTION_NEUTRAL,
  ADMIN_ACTION_SUCCESS,
  adminActionGrowClass,
} from "@/lib/admin-action-button-styles";
import type { MockReview } from "@/data/mock-panel-data";

interface AdminReviewActionsProps {
  review: MockReview;
  onDeleted?: () => void;
  /** دکمه‌های فشرده در جدول لیست */
  compact?: boolean;
  /** داخل حباب نظر — موبایل جمع‌وجور */
  inBubble?: boolean;
  /** پاسخ اینلاین فعال است */
  replyActive?: boolean;
  /** کلیک دکمه پاسخ — در جزئیات toggle، در جدول باز کردن نمای جزئیات */
  onReplyClick?: () => void;
}

export function AdminReviewActions({
  review,
  onDeleted,
  compact = false,
  inBubble = false,
  replyActive = false,
  onReplyClick,
}: AdminReviewActionsProps) {
  const { t } = useLocale();
  const updateStatus = useUpdateReviewStatus();
  const remove = useDeleteReview();

  // در جدول لیست، اندازهٔ دکمه‌ها همان استاندارد سایر فرم‌ها است: دسکتاپ
  // پیش‌فرض و موبایل فشرده. استایل حباب فقط داخل حباب نظر استفاده می‌شود.
  const compactBtn = inBubble
    ? ADMIN_REVIEW_BUBBLE_ACTION_BTN
    : compact
      ? "admin-action-btn--grow min-w-0 max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px] max-lg:leading-tight"
      : adminActionGrowClass(false);

  return (
    <>
      {review.status === "pending" ? (
        <button
          type="button"
          disabled={updateStatus.isPending}
          onClick={() =>
            updateStatus.mutate({ id: review.id, status: "approved" })
          }
          className={`${ADMIN_ACTION_SUCCESS} ${compactBtn}`}
        >
          {t("common.approve")}
        </button>
      ) : null}
      {review.status === "approved" && onReplyClick ? (
        <button
          type="button"
          onClick={onReplyClick}
          className={`${ADMIN_ACTION_NEUTRAL} ${compactBtn} ${
            replyActive ? "ring-2 ring-orange-300/40" : ""
          }`}
        >
          {t("admin.reviewsPanel.reply")}
        </button>
      ) : null}
      <button
        type="button"
        disabled={remove.isPending}
        onClick={() => remove.mutate(review.id, { onSuccess: onDeleted })}
        className={`${ADMIN_ACTION_DELETE_TEXT} ${compactBtn}`}
      >
        {t("common.delete")}
      </button>
    </>
  );
}
