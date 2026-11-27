"use client";

import { useMemo, useState } from "react";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import {
  AdminReviewDetailPanel,
  type AdminReviewDetailMode,
} from "@/components/organisms/admin/AdminReviewDetailPanel";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useAdminCatalog } from "@/hooks/queries/use-admin-panel";
import { AdminReviewActions } from "@/components/molecules/admin/AdminReviewActions";
import { queryKeys } from "@/lib/query/keys";
import {
  filterAdminReviews,
  filterAdminReviewsByStatus,
  type AdminReviewStatusFilter,
} from "@/lib/admin-review-search";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import type { MockReview } from "@/data/mock-panel-data";

/**
 * ترتیب چیپ‌ها = ترتیب نمایش. در RTL اولین آیتم راست‌ترین است، پس «همه» اول
 * می‌آید تا در نوار جستجو سمت راست و اولین دکمه باشد.
 */
const REVIEW_STATUS_FILTERS: AdminReviewStatusFilter[] = [
  "all",
  "pending",
  "approved",
];

const TRUNCATE_ONE_LINE =
  "block max-w-full truncate whitespace-nowrap";

/**
 * عرض ستون‌ها با درصد ثابت + `table-fixed` روی جدول.
 *
 * قبلاً ستون‌ها عرض محتوایی داشتند (`max-w-[14rem]` برای محصول/نظر و
 * `min-w-[14rem]` برای عملیات) و جدول `table-fixed` نداشت. لِی‌اوت خودکار
 * مجموع عرض‌ها را از عرض پنل بیشتر می‌کرد و چون پنل ارتفاع ثابت با
 * `overflow-hidden` است، ستون آخر (عملیات) بیرون می‌زد و کلاً دیده نمی‌شد.
 * حالا مثل فرم استعلام‌ها: درصدهای ثابت که مجموعشان ۱۰۰٪ است.
 */
const COL_PRODUCT = "lg:w-[26%] xl:w-[20%] min-w-0 overflow-hidden lg:!px-2";
const COL_USER = "lg:w-[13%] xl:w-[11%] min-w-0 overflow-hidden lg:!px-2";
const COL_RATING = "lg:w-[8%] xl:w-[7%] whitespace-nowrap lg:!px-1.5";
/** ستون نظر فقط از xl — زیر آن ستون‌ها جا نمی‌شوند و عملیات بیرون می‌زد */
const COL_COMMENT = "xl:w-[20%] min-w-0 overflow-hidden lg:!px-2";
const COL_STATUS = "lg:w-[16%] xl:w-[13%] whitespace-nowrap lg:!px-1.5";
/**
 * ستون عملیات — عرض ثابت درصدی که سه دکمهٔ فشرده (تایید/پاسخ/حذف) با
 * `flex-shrink: 0` داخلش جا شوند. دکمه‌ها جمع نمی‌شوند، پس اگر عرض ستون از
 * جمع عرض واقعی‌شان کمتر شود از قاب بیرون می‌زنند — همان باگ گزارش‌شده.
 *
 * مجموع درصدها دقیقاً ۱۰۰٪ است (lg پنج ستون، xl شش ستون با ستون نظر) تا
 * `table-fixed` فضای اضافه بین ستون‌ها پخش نکند و ستون عملیات پهن‌تر از
 * نیاز نشود.
 *
 * پدینگ افقی هم کم شده (`lg:!px-2` / `lg:!px-1`): پدینگ پیش‌فرض `px-5` روی
 * شش ستون حدود ۲۴۰px از عرض پنل را می‌گرفت.
 */
const COL_ACTIONS = "lg:w-[37%] xl:w-[29%] whitespace-nowrap";

type ReviewDetailView = {
  mode: AdminReviewDetailMode;
  anchor: MockReview;
  openReply?: boolean;
};

export function AdminReviewsPanel() {
  const { t } = useLocale();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<AdminReviewStatusFilter>("pending");
  const [detailView, setDetailView] = useState<ReviewDetailView | null>(null);

  const { data: reviews = [], isLoading, isError, refetch } =
    useAdminCatalog<MockReview>(
      queryKeys.admin.reviews(),
      "/backend/admin/reviews"
    );
  const filteredReviews = useMemo(() => {
    const byStatus = filterAdminReviewsByStatus(reviews, statusFilter);
    return filterAdminReviews(byStatus, searchQuery);
  }, [reviews, statusFilter, searchQuery]);

  function statusFilterLabel(filter: AdminReviewStatusFilter): string {
    if (filter === "all") return t("admin.usersFilterAll");
    return t(`status.${filter}`);
  }

  const columns = [
    {
      key: "product",
      header: t("admin.product"),
      align: "start" as const,
      className: `${COL_PRODUCT} max-lg:w-[50%] max-lg:max-w-none max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:px-1.5`,
      render: (r: MockReview) => (
        <button
          type="button"
          title={r.product_name}
          onClick={(e) => {
            e.stopPropagation();
            setDetailView({ mode: "product", anchor: r });
          }}
          className={`w-full min-w-0 cursor-pointer text-start font-dana text-orange-300 transition-colors hover:text-orange-200 hover:underline max-lg:text-xs ${TRUNCATE_ONE_LINE}`}
        >
          {r.product_name}
        </button>
      ),
    },
    {
      key: "user",
      header: t("admin.user"),
      align: "start" as const,
      className: `${COL_USER} max-lg:w-[17%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:!px-0 max-lg:!pe-0 max-lg:!ps-1`,
      render: (r: MockReview) => (
        <button
          type="button"
          title={r.user_name}
          onClick={(e) => {
            e.stopPropagation();
            setDetailView({ mode: "user", anchor: r });
          }}
          className={`w-full min-w-0 cursor-pointer text-start font-dana text-orange-300 transition-colors hover:text-orange-200 hover:underline max-lg:text-xs ${TRUNCATE_ONE_LINE}`}
        >
          {r.user_name}
        </button>
      ),
    },
    {
      key: "rating",
      header: t("admin.rating"),
      align: "center" as const,
      className: `${COL_RATING} max-lg:w-[9%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:!px-0 max-lg:text-xs`,
      render: (r: MockReview) => (
        <span dir="ltr" className="inline-block tabular-nums max-lg:text-xs">
          {r.rating}/5
        </span>
      ),
    },
    {
      key: "comment",
      header: t("admin.reviewsPanel.comment"),
      align: "start" as const,
      className: `hidden xl:table-cell ${COL_COMMENT}`,
      render: (r: MockReview) => {
        const text = r.comment?.trim() || "—";
        return (
          <span
            title={text === "—" ? undefined : text}
            className={`text-xs text-zinc-600 dark:text-gray-300 ${TRUNCATE_ONE_LINE}`}
          >
            {text}
          </span>
        );
      },
    },
    {
      key: "status",
      header: t("admin.status"),
      align: "center" as const,
      className: `${COL_STATUS} max-lg:w-[24%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:!ps-0 max-lg:!pe-1`,
      render: (r: MockReview) => (
        <>
          <span className="flex justify-center max-lg:min-w-0 lg:hidden">
            <StatusBadge
              status={r.status}
              className="max-w-full truncate whitespace-nowrap px-1.5 py-0.5 text-[10px] leading-tight"
            />
          </span>
          <span className="hidden lg:inline">
            <StatusBadge status={r.status} />
          </span>
        </>
      ),
    },
    {
      key: "actions",
      header: t("common.actions"),
      align: "center" as const,
      /* پدینگ کم تا سه دکمهٔ عملیات داخل ستون بمانند و از قاب بیرون نزنند */
      className: `hidden lg:table-cell lg:!px-1 ${COL_ACTIONS}`,
      render: (r: MockReview) => (
        <div
          className="flex w-full min-w-0 flex-nowrap items-center justify-center gap-1 max-lg:gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <AdminReviewActions
            review={r}
            compact
            onReplyClick={() =>
              setDetailView({
                mode: "product",
                anchor: r,
                openReply: true,
              })
            }
          />
        </div>
      ),
    },
  ];

  if (isLoading) {
    return <p className="font-dana text-gray-500">{t("common.loading")}</p>;
  }

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("common.error")}</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="text-sm font-dana text-orange-300 hover:underline"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  if (detailView) {
    const liveAnchor =
      reviews.find((r) => r.id === detailView.anchor.id) ?? detailView.anchor;
    return (
      <AdminReviewDetailPanel
        mode={detailView.mode}
        anchor={liveAnchor}
        reviews={reviews}
        initialReplyComposeId={
          detailView.openReply ? liveAnchor.id : null
        }
        onBack={() => setDetailView(null)}
      />
    );
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.reviews")}
        </h2>
      </div>

      <AdminPanelSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder={t("admin.reviewsPanel.searchPlaceholder")}
        trailing={
          <AdminPanelSearchStatusFilters
            filters={REVIEW_STATUS_FILTERS}
            value={statusFilter}
            onChange={setStatusFilter}
            getLabel={statusFilterLabel}
            ariaLabel={t("admin.status")}
          />
        }
      />

      <AdminListWithScrollbarRail
        contentKey={`reviews-${statusFilter}-${searchQuery}-${filteredReviews.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filteredReviews}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          /* `table-fixed` + عرض درصدی: مجموع ستون‌ها هرگز از قاب بیرون نمی‌زند.
             بدون `min-w` — وگرنه روی پنل باریک جدول از قاب پهن‌تر می‌شد و چون
             wrapper اسکرول ندارد، ستون عملیات بریده می‌شد. */
          tableClassName="min-w-0 w-full table-fixed"
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
