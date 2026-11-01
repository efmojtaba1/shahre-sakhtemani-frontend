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

const REVIEW_STATUS_FILTERS: AdminReviewStatusFilter[] = [
  "pending",
  "approved",
  "all",
];

/** ستون‌های فشرده — عرض به اندازه محتوا */
const FIT_CONTENT_COL = "w-0 whitespace-nowrap px-3";

const TRUNCATE_ONE_LINE =
  "block max-w-full truncate whitespace-nowrap";

/** حداکثر عرض ستون + برش متن بلند */
const PRODUCT_COL = "max-w-[14rem] min-w-0 overflow-hidden";
const COMMENT_COL = "max-w-[20rem] min-w-0 overflow-hidden";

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
      className: `${PRODUCT_COL} max-lg:w-[54%] max-lg:max-w-none max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:px-1.5`,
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
      className:
        "max-lg:w-[18%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:!px-0 max-lg:!pe-0 max-lg:!ps-1",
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
      className: `${FIT_CONTENT_COL} max-lg:w-[9%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:!px-0 max-lg:text-xs`,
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
      className: `hidden lg:table-cell ${COMMENT_COL}`,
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
      className: `${FIT_CONTENT_COL} max-lg:w-[19%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:!ps-0 max-lg:!pe-1`,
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
      className:
        "hidden lg:table-cell w-0 whitespace-nowrap px-2 min-w-[14rem] lg:min-w-[14rem]",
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
          tableClassName="min-w-0 w-full max-lg:table-fixed lg:min-w-[32rem]"
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
