"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { PanelLoadState } from "@/components/molecules/dashboard/PanelLoadState";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_FORM_LABEL_CLASS } from "@/lib/admin-form-label-styles";
import { toApiError } from "@/lib/api/client";
import { normalizeAdminSearchText } from "@/lib/admin-user-search";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import {
  useAdminWithdrawals,
  useResolveWithdrawal,
} from "@/hooks/queries/use-admin-withdrawals";
import { useQuery } from "@tanstack/react-query";
import { queryFetch } from "@/lib/query/fetcher";
import { normalizeAdminUser } from "@/lib/admin-user-status";
import type { MockAdminUser, MockWithdrawal } from "@/data/mock-panel-data";

const STATUS_FILTERS = ["all", "pending", "paid", "rejected"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

const REJECT_REASON_MIN_LENGTH = 10;

type PendingAction = {
  item: MockWithdrawal;
  action: "approve" | "reject";
};

function WithdrawalActionModal({
  pending,
  onClose,
}: {
  pending: PendingAction;
  onClose: () => void;
}) {
  const { t, formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const resolve = useResolveWithdrawal();
  const [referenceNumber, setReferenceNumber] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [error, setError] = useState("");
  const isApprove = pending.action === "approve";

  async function submit() {
    setError("");
    if (isApprove) {
      try {
        await resolve.mutateAsync({ id: pending.item.id, action: "approve", reference_number: referenceNumber.trim() });
        toast.success(t("admin.withdrawals.resolved"));
        onClose();
      } catch (e) {
        toast.error(toApiError(e).message);
      }
      return;
    }
    const reason = rejectReason.trim();
    if (reason.length < REJECT_REASON_MIN_LENGTH) {
      setError(t("admin.withdrawals.rejectReasonHint"));
      return;
    }
    try {
      await resolve.mutateAsync({ id: pending.item.id, action: "reject", admin_message: reason });
      toast.success(t("admin.withdrawals.resolved"));
      onClose();
    } catch (e) {
      toast.error(toApiError(e).message);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label={t("common.close")}
        disabled={resolve.isPending}
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
      />
      <div className="relative z-10 flex w-full max-w-md flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-xl dark:border-white/10 dark:bg-zinc-800">
        <h3 className="font-dana-demibold text-sm text-zinc-700 dark:text-white">
          {isApprove ? t("admin.withdrawals.approveTitle") : t("admin.withdrawals.rejectTitle")}
        </h3>
        <div className="flex flex-col gap-1 rounded-xl bg-gray-50 p-3 text-sm dark:bg-white/5">
          <span className="font-dana text-zinc-700 dark:text-white">{pending.item.supplier_name}</span>
          <span className="font-dana text-zinc-500 dark:text-zinc-400">{formatMoney(pending.item.amount)}</span>
          <span className="font-dana text-xs text-zinc-500 dark:text-zinc-400">{formatDateTime(pending.item.created_at)}</span>
        </div>
        {isApprove ? (
          <label className="flex flex-col gap-1.5">
            <span className={ADMIN_FORM_LABEL_CLASS}>{t("admin.withdrawals.referenceNumber")}</span>
            <input
              dir="ltr"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              maxLength={100}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-white/10 dark:bg-zinc-900 dark:text-white"
            />
          </label>
        ) : (
          <label className="flex flex-col gap-1.5">
            <span className={ADMIN_FORM_LABEL_CLASS}>
              {t("admin.withdrawals.rejectReason")} ({t("admin.withdrawals.rejectReasonHint")})
            </span>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-white/10 dark:bg-zinc-900 dark:text-white"
            />
          </label>
        )}
        {error ? <p className="text-xs font-dana text-red-500">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={resolve.isPending} className={ADMIN_SECONDARY_ACTION_CLASS}>
            {t("common.cancel")}
          </button>
          <Button
            variant={isApprove ? "primary" : "ghost"}
            className={isApprove ? undefined : "!text-red-500"}
            disabled={resolve.isPending || (isApprove && !referenceNumber.trim())}
            onClick={submit}
          >
            {isApprove ? t("common.approve") : t("common.reject")}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * شناسهٔ کاربر برای لینک «مشاهده پروفایل».
 *
 * ترجیح با `user_id` پاسخ API است؛ اگر بک‌اند لایو آن را برنگرداند (دیپلوی
 * نشده)، با شمارهٔ موبایل — و بعد نام — از فهرست کاربران پیدا می‌شود تا لینک
 * به‌جای فهرست، مستقیم به فرم مشاهدهٔ همان کاربر برود.
 */
function resolveUserId(
  row: MockWithdrawal,
  users: MockAdminUser[]
): number | null {
  if (row.user_id) return row.user_id;
  const digits = row.phone?.replace(/\D/g, "") ?? "";
  if (digits) {
    const byPhone = users.find(
      (u) =>
        ((u.mobile ?? "") || ((u as { phone?: string }).phone ?? "")).replace(
          /\D/g,
          ""
        ) === digits
    );
    if (byPhone) return byPhone.id;
  }
  const name = normalizeAdminSearchText(row.supplier_name ?? "");
  if (!name) return null;
  const byName = users.find(
    (u) => normalizeAdminSearchText(u.name ?? "") === name
  );
  return byName?.id ?? null;
}

/**
 * تأیید/رد برداشت‌ها — React Query
 *
 * چیدمان هم‌شکل فهرست محصولات: عنوان و دکمهٔ «تحلیل مالی» (به‌جای دکمهٔ بازگشت)
 * در سربرگ، نوار جستجو بالای فهرست و چیپ‌های فیلتر وضعیت در انتهای همان نوار
 * (سمت چپ در RTL) — میزبان `trailing` نوار جستجو.
 */
export function AdminWithdrawalsPanel() {
  const { t, locale, formatDateTime } = useLocale();
  const { formatMoneyNoUnit, unitLabel } = useCurrency();
  const {
    data: items = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useAdminWithdrawals();
  // فهرست کاربران فقط برای پیدا کردن شناسهٔ کاربرِ هر برداشت (فال‌بک وقتی
  // پاسخ API فیلد user_id را ندارد)
  // فهرست کاربران با سقف بالا (صفحه‌بندی پیش‌فرض ۱۵ نفر است) — فقط برای
  // تطبیق موبایل/نام و رسیدن به شناسهٔ کاربر
  const { data: users = [] } = useQuery({
    queryKey: ["admin", "withdrawal-user-directory"],
    queryFn: async () => {
      const res = await queryFetch<{ data?: unknown }>(
        "/backend/admin/users?per_page=500"
      );
      const payload = res?.data as
        | { data?: unknown }
        | unknown[] 
        | undefined;
      const list = Array.isArray(payload)
        ? payload
        : Array.isArray((payload as { data?: unknown })?.data)
          ? ((payload as { data: unknown[] }).data)
          : [];
      // UserResource فیلد `phone` می‌فرستد نه `mobile` — نرمال‌سازی تا تطبیق
      // موبایل و نام روی دادهٔ واقعی انجام شود
      return (list as Array<Partial<MockAdminUser> & { phone?: string }>).map(
        (u) => normalizeAdminUser({ ...u, mobile: u.mobile || u.phone })
      ) as MockAdminUser[];
    },
    staleTime: 5 * 60 * 1000,
  });
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [pending, setPending] = useState<PendingAction | null>(null);

  const visibleItems = useMemo(() => {
    const byStatus =
      filter === "all" ? items : items.filter((row) => row.status === filter);
    const q = normalizeAdminSearchText(searchQuery);
    if (!q) return byStatus;
    return byStatus.filter((row) =>
      normalizeAdminSearchText(
        [row.supplier_name, row.phone, row.account, row.reference_number]
          .filter(Boolean)
          .join(" ")
      ).includes(q)
    );
  }, [items, filter, searchQuery]);

  const statusLabel = (value: StatusFilter) =>
    t(`admin.withdrawals.filter.${value}`);

  const columns = [
    {
      key: "supplier",
      header: t("admin.withdrawals.supplier"),
      // ردیف اول نام و نام خانوادگی، ردیف دوم موبایل — هر دو کامل و بدون شکستن
      className: "whitespace-nowrap",
      render: (row: MockWithdrawal) => (
        <div className="flex min-w-0 flex-col items-start gap-0.5 whitespace-nowrap">
          <Link
            href={
              resolveUserId(row, users)
                ? `/admin/users/${resolveUserId(row, users)}`
                : "/admin/users"
            }
            className="w-fit text-orange-300 hover:underline"
            title={t("admin.userViewProfile")}
          >
            {row.supplier_name}
          </Link>
          <span
            dir="ltr"
            className="w-fit text-xs tabular-nums text-zinc-500 dark:text-zinc-400"
          >
            {row.phone?.trim() ? formatMobileForDisplay(row.phone, locale) : "—"}
          </span>
        </div>
      ),
    },
    {
      key: "amount",
      // واحد پول فقط در هدر (داخل پرانتز) — نه کنار مبلغ
      header: `${t("admin.amount")} (${unitLabel})`,
      render: (row: MockWithdrawal) => (
        <span className="tabular-nums">{formatMoneyNoUnit(row.amount)}</span>
      ),
    },
    {
      key: "account",
      header: t("admin.withdrawals.account"),
      render: (row: MockWithdrawal) => (
        <span dir="ltr" className="text-xs">
          {row.account || "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: t("admin.status"),
      // عرض یکسان همهٔ بج‌های وضعیت — طولانی‌ترین برچسب (پرداخت شده) ملاک است
      render: (row: MockWithdrawal) => (
        <StatusBadge status={row.status} className="min-w-[5.75rem]" />
      ),
    },
    {
      key: "reference",
      header: t("admin.withdrawals.reference"),
      render: (row: MockWithdrawal) => (
        <span dir="ltr" className="text-xs">
          {row.reference_number || "—"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: t("admin.withdrawals.createdAt"),
      render: (row: MockWithdrawal) => formatDateTime(row.created_at),
    },
    {
      key: "actions",
      header: t("common.actions"),
      render: (row: MockWithdrawal) =>
        row.status === "pending" ? (
          <div className="flex gap-2">
            <Button
              className="!py-1 !px-2 !text-xs"
              onClick={() => setPending({ item: row, action: "approve" })}
            >
              {t("common.approve")}
            </Button>
            <Button
              variant="ghost"
              className="!py-1 !px-2 !text-xs !text-red-500"
              onClick={() => setPending({ item: row, action: "reject" })}
            >
              {t("common.reject")}
            </Button>
          </div>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <PanelLoadState
      fill
      isLoading={isLoading}
      isError={isError}
      hasData={items.length > 0}
      onRetry={() => refetch()}
      emptyMessage={t("common.noData")}
    >
      <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} ${ADMIN_FINANCE_UI_CLASS} admin-withdrawals-ui`}>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("dashboard.nav.withdrawals")}
          </h2>
          <Link href="/admin/analytics" className={ADMIN_SECONDARY_ACTION_CLASS}>
            <span className="max-lg:hidden">
              <AdminBackIcon />
            </span>
            <span>{t("admin.financialAnalytics")}</span>
          </Link>
        </div>

        <div className="shrink-0 space-y-2">
          <AdminPanelSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={t("admin.withdrawals.searchPlaceholder")}
            placeholderMobile={t("admin.withdrawals.searchPlaceholderShort")}
            trailing={
              <AdminPanelSearchStatusFilters
                filters={STATUS_FILTERS}
                value={filter}
                onChange={setFilter}
                getLabel={statusLabel}
                ariaLabel={t("admin.withdrawals.statusFilter")}
              />
            }
          />
          {isFetching && (
            <p className="text-sm font-dana text-gray-500">{t("common.updating")}</p>
          )}
        </div>

        <AdminListWithScrollbarRail
          snapOnMobile
          scrollableX
          contentKey={`withdrawals-${filter}-${searchQuery}-${visibleItems.length}`}
        >
          <DataTable
            columns={columns}
            data={visibleItems}
            emptyMessage={t("common.noData")}
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
          />
        </AdminListWithScrollbarRail>
        {pending ? <WithdrawalActionModal pending={pending} onClose={() => setPending(null)} /> : null}
      </div>
    </PanelLoadState>
  );
}
