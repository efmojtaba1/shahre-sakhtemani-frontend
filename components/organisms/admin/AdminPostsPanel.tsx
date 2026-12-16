"use client";

import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable, type DataTableColumn } from "@/components/molecules/dashboard/DataTable";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { useLocale } from "@/components/providers/LocaleProvider";
import { toPersianDigits } from "@/lib/i18n/format";
import {
  useAdminPosts,
  useDeletePost,
  type AdminPost,
} from "@/hooks/queries/use-admin-posts";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import {
  ADMIN_ACTION_NEUTRAL,
  ADMIN_ACTION_DANGER,
} from "@/lib/admin-action-button-styles";
import { Icon } from "@/components/atoms/Icon";
import { useState } from "react";

const STATUS_LABEL: Record<number, { fa: string; cls: string }> = {
  0: {
    fa: "پیش‌نویس",
    cls: "bg-gray-100 text-gray-700 dark:bg-zinc-700 dark:text-gray-300",
  },
  1: {
    fa: "منتشر شده",
    cls: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  },
  2: {
    fa: "در انتظار تأیید",
    cls: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  },
  3: {
    fa: "بایگانی",
    cls: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  },
};

function statusValue(p: AdminPost): number {
  if (typeof p.status === "number") return p.status;
  return p.status?.value ?? 0;
}

/**
 * مدیریت مقالات وبلاگ — لیست + ایجاد + ویرایش
 */
export function AdminPostsPanel() {
  const { t, locale } = useLocale();
  const router = useRouter();
  const { data: posts = [], isLoading } = useAdminPosts();
  const remove = useDeletePost();
  const [searchQuery, setSearchQuery] = useState("");

  if (isLoading) {
    return (
      <AdminPanelLoading />
    );
  }

  const filtered = posts.filter((p) =>
    !searchQuery.trim()
      ? true
      : String(p.title ?? "")
          .toLowerCase()
          .includes(searchQuery.trim().toLowerCase())
  );

  const columns: DataTableColumn<AdminPost>[] = [
    {
      key: "title",
      header: "عنوان مقاله",
      render: (p: AdminPost) => (
        <span className="block truncate font-medium text-zinc-700 dark:text-white">
          {p.title || "بدون عنوان"}
        </span>
      ),
    },
    {
      key: "image",
      header: "تصویر",
      align: "center" as const,
      className: "hidden lg:table-cell",
      render: (p: AdminPost) =>
        p.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.image_url}
            alt={p.title ?? ""}
            className="h-10 w-14 rounded-lg object-cover"
          />
        ) : (
          <span className="text-zinc-300">—</span>
        ),
    },
    {
      key: "status",
      header: "وضعیت",
      align: "center" as const,
      render: (p: AdminPost) => {
        const st = STATUS_LABEL[statusValue(p)] ?? STATUS_LABEL[0];
        return (
          <span
            className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold ${st.cls}`}
          >
            {st.fa}
          </span>
        );
      },
    },
    {
      key: "created_at_jalali",
      header: "تاریخ",
      align: "center" as const,
      className: "hidden lg:table-cell",
      render: (p: AdminPost) => (
        <span className="num text-xs text-zinc-500">
          {/* تاریخ شمسی از API لاتین می‌آید؛ در سایت فارسی با ارقام فارسی */}
          {p.created_at_jalali
            ? locale === "fa"
              ? toPersianDigits(p.created_at_jalali)
              : p.created_at_jalali
            : "—"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "عملیات",
      align: "center" as const,
      // عرض ستون ثابت: دو دکمه به طور مساوی تقسیم می شوند تا لبهٔ آخر با
      // پدینگ ۲۰px از بوردر کناری جدول بماند (قانون سراسری ستون عملیات).
      className:
        "min-w-0 whitespace-nowrap max-lg:w-[24%] max-lg:px-0.5 lg:w-[11rem] lg:min-w-[11rem] lg:max-w-[11rem]",
      render: (p: AdminPost) => {
        const rowClass = "flex w-full min-w-0 flex-wrap items-center justify-center gap-2 max-lg:gap-1 lg:flex-nowrap";
        const btnClass = (variant: string) =>
          `${variant} admin-action-btn--grow min-w-0 max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px] max-lg:leading-tight`;
        return (
          // کلیک روی ردیف هم فرم ویرایش را باز می‌کند؛ دکمه‌های عملیات نباید
          // باعث ناوبری دوباره (یا رفتن به ویرایش هنگام حذف) شوند.
          <div className={rowClass} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => router.push(`/admin/posts/${p.id}/edit`)}
              className={btnClass(ADMIN_ACTION_NEUTRAL)}
            >
              ویرایش
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirm("این مقاله حذف شود؟")) remove.mutate(p.id);
              }}
              disabled={remove.isPending}
              className={btnClass(ADMIN_ACTION_DANGER)}
            >
              حذف
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.posts")}
        </h2>
        <Link href="/admin/posts/new" className={ADMIN_SECONDARY_ACTION_CLASS}>
          <Icon name="plus" className="h-4 w-4 shrink-0" />
          <span>ایجاد مقاله جدید</span>
        </Link>
      </div>

      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="جستجوی عنوان مقاله..."
        />
      </div>

      <AdminListWithScrollbarRail snapOnMobile contentKey={`posts-${filtered.length}`}>
        <DataTable
          columns={columns}
          data={filtered}
          onRowClick={(p) => router.push(`/admin/posts/${p.id}/edit`)}
          emptyMessage="مقاله‌ای یافت نشد"
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
