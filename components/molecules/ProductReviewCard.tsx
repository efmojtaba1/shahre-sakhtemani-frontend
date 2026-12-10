"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { LOCALE_DIRECTION } from "@/config/i18n";
import { formatDateByLocale, localeToNumberFormat, normalizeNumberSeparators } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";
import type { ProductReview } from "@/types/models";
import {
  ADMIN_REVIEW_BUBBLE_FOOTER_CLASS,
  ADMIN_REVIEW_SHOP_BUBBLE_CLASS,
  ADMIN_REVIEW_USER_BUBBLE_CLASS,
} from "@/lib/admin-review-bubble-styles";
import { ShopReplyHeader } from "@/components/molecules/ShopReplyHeader";

interface ProductReviewCardProps {
  review: ProductReview;
  /** نمایش فشرده در لیست صفحه محصول */
  compact?: boolean;
  /** پنهان کردن پاسخ فروشگاه (پنل ادمین) */
  hideShopReply?: boolean;
  /** برچسب جایگزین نام کاربر — مثلاً نام محصول در نمای نظرات یک کاربر */
  productNameLabel?: string;
  /** عرض کامل حباب (پنل ادمین) */
  fullWidth?: boolean;
  /** محتوای داخل حباب — مثلاً دکمه‌های تأیید/حذف */
  bubbleFooter?: ReactNode;
  /** زیر حباب کاربر — مثلاً فرم پاسخ ادمین */
  belowUserBubble?: ReactNode;
  /** کنار امتیاز — مثلاً وضعیت تأیید در پنل ادمین */
  ratingAside?: ReactNode;
}

function formatReviewDate(iso: string, locale: LocaleCode) {
  return formatDateByLocale(iso, locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function isRtlLocale(locale: LocaleCode) {
  return LOCALE_DIRECTION[locale] === "rtl";
}

function ReviewMeta({
  name,
  date,
  dateTime,
  className = "",
}: {
  name: string;
  date: string;
  dateTime: string;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center gap-2 min-w-0 text-xs flex-1 ${className}`}
    >
      <span className="font-dana-medium text-zinc-600 dark:text-zinc-300 truncate">
        {name}
      </span>
      <span
        aria-hidden
        className="shrink-0 text-gray-300 dark:text-zinc-500 select-none px-0.5"
      >
        ·
      </span>
      <time
        dateTime={dateTime}
        className="shrink-0 font-dana text-gray-400 dark:text-gray-500 tabular-nums whitespace-nowrap"
      >
        {date}
      </time>
    </div>
  );
}

function UserAvatar({
  avatar,
}: {
  name: string;
  avatar?: string | null;
}) {
  if (avatar?.trim()) {
    return (
      <div className="shrink-0 h-9 w-9 overflow-hidden rounded-full ring-2 ring-white dark:ring-zinc-800 shadow-sm">
        <Image
          src={avatar}
          alt=""
          width={36}
          height={36}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className="shrink-0 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-zinc-200 to-zinc-100 dark:from-zinc-600 dark:to-zinc-700 text-zinc-500 dark:text-zinc-300 ring-2 ring-white dark:ring-zinc-800 shadow-sm"
      aria-hidden
    >
      <Icon name="user" className="w-4 h-4" />
    </div>
  );
}

const BUBBLE_MAX = "max-w-[min(100%,40rem)]";

/** امتیاز — همان استایل نمایش بالای ستاره‌ها در فرم ثبت نظر */
function ReviewRatingScore({
  rating,
  locale,
  max = 5,
}: {
  rating: number;
  locale: LocaleCode;
  max?: number;
}) {
  const numLocale = localeToNumberFormat(locale);
  return (
    <p
      className="font-morabba-medium text-orange-400 leading-none tabular-nums shrink-0"
      dir="ltr"
    >
      <span className="text-3xl">{normalizeNumberSeparators(rating.toLocaleString(numLocale))}</span>
      <span className="text-base text-gray-400 dark:text-gray-500 font-dana ms-1">
        / {normalizeNumberSeparators(max.toLocaleString(numLocale))}
      </span>
    </p>
  );
}

function UserReviewHeader({
  userName,
  avatar,
  createdAt,
  rating,
  locale,
  rtl,
  ratingAside,
}: {
  userName: string;
  avatar?: string | null;
  createdAt: string;
  rating: number;
  locale: LocaleCode;
  rtl: boolean;
  ratingAside?: ReactNode;
}) {
  const dateStr = formatReviewDate(createdAt, locale);

  return (
    <div
      className="flex items-center justify-between gap-4 mb-2 w-full min-w-0"
      dir="ltr"
    >
      <div className="flex shrink-0 items-center gap-3">
        <ReviewRatingScore rating={rating} locale={locale} />
        {ratingAside ? (
          <div className="flex shrink-0 items-center">{ratingAside}</div>
        ) : null}
      </div>
      {rtl ? (
        <div className="flex items-center gap-2 min-w-0 text-xs" dir="rtl">
          <UserAvatar name={userName} avatar={avatar} />
          <span className="font-dana-medium text-zinc-600 dark:text-zinc-300 truncate">
            {userName}
          </span>
          <span
            aria-hidden
            className="shrink-0 text-gray-300 dark:text-zinc-500 select-none px-0.5"
          >
            ·
          </span>
          <time
            dateTime={createdAt}
            dir="rtl"
            className="shrink-0 font-dana text-gray-400 dark:text-gray-500 tabular-nums whitespace-nowrap"
          >
            {dateStr}
          </time>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 min-w-0">
          <UserAvatar name={userName} avatar={avatar} />
          <ReviewMeta
            name={userName}
            date={dateStr}
            dateTime={createdAt}
          />
        </div>
      )}
    </div>
  );
}

/**
 * یک رشته نظر — حباب کاربر و پاسخ فروشگاه به سبک چت
 */
export function ProductReviewCard({
  review,
  compact = false,
  hideShopReply = false,
  productNameLabel,
  fullWidth = false,
  bubbleFooter,
  belowUserBubble,
  ratingAside,
}: ProductReviewCardProps) {
  const { t, locale, dir: localeDir } = useLocale();
  const rtl = isRtlLocale(locale);
  const bubbleTextAlign = rtl ? "text-right" : "text-left";
  const reply = hideShopReply ? null : review.admin_reply;
  const replyAuthor = reply?.author?.trim() || t("product.reviewReplyLabel");
  const userName = review.user?.name ?? t("product.reviewAnonymous");
  const headerName = productNameLabel?.trim() || userName;
  const shellClass = fullWidth
    ? "flex w-full min-w-0 flex-col items-stretch"
    : `${BUBBLE_MAX} flex flex-col items-start`;

  return (
    <article className="py-4 border-b border-gray-100/80 dark:border-white/5 last:border-0">
      <div className={shellClass}>
        <UserReviewHeader
          userName={headerName}
          avatar={productNameLabel ? null : review.user?.avatar}
          createdAt={review.created_at}
          rating={review.rating}
          locale={locale}
          rtl={rtl}
          ratingAside={ratingAside}
        />
        <div
          dir={localeDir}
          className={`${ADMIN_REVIEW_USER_BUBBLE_CLASS} ${bubbleTextAlign}`}
        >
          <p
            className={`font-dana text-zinc-700 dark:text-zinc-200 leading-7 ${
              compact ? "text-sm line-clamp-4" : "text-sm"
            }`}
          >
            {review.comment}
          </p>
          {bubbleFooter ? (
            <div
              className={ADMIN_REVIEW_BUBBLE_FOOTER_CLASS}
              onClick={(e) => e.stopPropagation()}
            >
              {bubbleFooter}
            </div>
          ) : null}
        </div>
      </div>

      {belowUserBubble}

      {reply?.body?.trim() && (
        <div className="w-full flex justify-start mt-3" dir="ltr">
          <div
            className={`${
              fullWidth ? "w-full" : BUBBLE_MAX
            } flex flex-col items-start`}
          >
            <ShopReplyHeader author={replyAuthor} />
            <div
              dir={localeDir}
              className={`${ADMIN_REVIEW_SHOP_BUBBLE_CLASS} ${bubbleTextAlign}`}
            >
              <p
                className={`font-dana text-zinc-700 dark:text-zinc-200 leading-7 ${
                  compact ? "text-sm line-clamp-3" : "text-sm"
                }`}
              >
                {reply.body}
              </p>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
