"use client";

import { useCallback, useId, useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useReplyToReview } from "@/hooks/queries/use-admin-reviews";
import { adminReviewReplyErrorKey } from "@/lib/admin-review-reply-errors";
import {
  ADMIN_REVIEW_BUBBLE_ACTION_BTN,
  ADMIN_REVIEW_BUBBLE_FOOTER_CLASS,
  ADMIN_REVIEW_SHOP_BUBBLE_CLASS,
} from "@/lib/admin-review-bubble-styles";
import {
  ADMIN_ACTION_NEUTRAL,
  ADMIN_ACTION_SUCCESS,
} from "@/lib/admin-action-button-styles";
import { ShopReplyHeader } from "@/components/molecules/ShopReplyHeader";
import type { MockReview } from "@/data/mock-panel-data";

interface AdminReviewReplyComposerProps {
  review: MockReview;
  onClose: () => void;
  onSuccess?: () => void;
}

export function AdminReviewReplyComposer({
  review,
  onClose,
  onSuccess,
}: AdminReviewReplyComposerProps) {
  const { t, dir: localeDir } = useLocale();
  const reply = useReplyToReview();
  const [body, setBody] = useState(
    () => review.admin_reply?.body?.trim() ?? ""
  );
  const [error, setError] = useState<string | null>(null);
  const textareaId = useId();
  const bubbleTextAlign =
    localeDir === "rtl" ? "text-right" : "text-left";
  const actionBtn = ADMIN_REVIEW_BUBBLE_ACTION_BTN;

  // همگام‌سازی متن پاسخ با نظر فعلی — الگوی تنظیم state در فاز رندر (جایگزین effect)
  const [prevReviewId, setPrevReviewId] = useState(review.id);
  const [prevReplyBody, setPrevReplyBody] = useState(review.admin_reply?.body);
  if (
    review.id !== prevReviewId ||
    review.admin_reply?.body !== prevReplyBody
  ) {
    setPrevReviewId(review.id);
    setPrevReplyBody(review.admin_reply?.body);
    setBody(review.admin_reply?.body?.trim() ?? "");
    setError(null);
  }

  const submitReply = useCallback(async () => {
    const text = body.trim();
    if (!text) {
      setError(t("admin.reviewsPanel.replyRequired"));
      return;
    }
    setError(null);
    try {
      await reply.mutateAsync({ id: review.id, body: text });
      onSuccess?.();
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : undefined;
      setError(t(adminReviewReplyErrorKey(message)));
    }
  }, [body, onClose, onSuccess, reply, review.id, t]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await submitReply();
  }

  function handleTextareaKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Enter" || e.shiftKey) return;
    e.preventDefault();
    void submitReply();
  }

  return (
    <div className="w-full flex justify-start mt-3" dir="ltr">
      <form
        onSubmit={handleSubmit}
        className="flex w-full min-w-0 flex-col items-start"
        onClick={(e) => e.stopPropagation()}
      >
        <ShopReplyHeader author={t("product.reviewReplyLabel")} />
        <div
          dir={localeDir}
          className={`${ADMIN_REVIEW_SHOP_BUBBLE_CLASS} ${bubbleTextAlign}`}
        >
          <label htmlFor={textareaId} className="sr-only">
            {t("admin.reviewsPanel.replyPlaceholder")}
          </label>
          <textarea
            id={textareaId}
            rows={3}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleTextareaKeyDown}
            placeholder={t("admin.reviewsPanel.replyPlaceholder")}
            className="w-full resize-y border-0 bg-transparent p-0 text-sm font-dana leading-7 text-zinc-700 outline-none placeholder:text-gray-400 dark:text-zinc-200 dark:placeholder:text-gray-500"
          />
          {error && (
            <p className="mt-2 text-xs font-dana text-red-500" role="alert">
              {error}
            </p>
          )}
          <div className={ADMIN_REVIEW_BUBBLE_FOOTER_CLASS}>
            <button
              type="button"
              disabled={reply.isPending}
              onClick={onClose}
              className={`${ADMIN_ACTION_NEUTRAL} ${actionBtn}`}
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={reply.isPending}
              className={`${ADMIN_ACTION_SUCCESS} ${actionBtn}`}
            >
              {reply.isPending
                ? t("common.saving")
                : t("admin.reviewsPanel.replySubmit")}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
