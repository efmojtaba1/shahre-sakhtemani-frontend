"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { AdminCatalogTableActions } from "@/components/molecules/admin/AdminCatalogTableActions";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useAdminBanners,
  useDeleteAdminBanner,
  useToggleAdminBanner,
} from "@/hooks/queries/use-admin-banners";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { BANNER_TYPE_OPTIONS, bannerTypeLabel } from "@/lib/banner-types";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
import { appToast } from "@/lib/toast";
import { resolvePublicImageDisplayUrl } from "@/lib/upload/display-url";
import type { Banner, BannerType } from "@/types/models";

type StatusFilter = "all" | "active" | "inactive";

/** دکمهٔ وضعیت قابل انتخاب/لغو — بدون لیست، هم‌ارتفاع با فیلتر نوع */
const STATUS_TOGGLE_BASE =
  "inline-flex h-8 shrink-0 cursor-pointer items-center rounded-lg border px-2.5 text-xs font-dana transition-all";
const STATUS_TOGGLE_ACTIVE =
  "border-orange-300/50 bg-orange-300/20 text-orange-300 dark:text-orange-200";
const STATUS_TOGGLE_IDLE =
  "border-gray-200 text-zinc-600 hover:border-orange-300/50 hover:text-orange-300 dark:border-white/15 dark:text-gray-300 dark:hover:text-orange-200";

/** فیلتر نوع بنر داخل نوار جستجو — هم‌ارتفاع با فیلتر وضعیت */
const FILTER_SELECT_CLASS =
  "h-8 max-lg:max-w-[7.5rem] shrink-0 cursor-pointer rounded-lg border border-gray-200 bg-white px-2 text-xs font-dana text-zinc-600 outline-none transition hover:border-orange-300/50 focus:border-orange-300 dark:border-white/15 dark:bg-zinc-800 dark:text-gray-300";

export function AdminBannersPanel() {
  const { t } = useLocale();
  const router = useRouter();
  const { data: banners = [], isLoading } = useAdminBanners();
  const toggle = useToggleAdminBanner();
  const remove = useDeleteAdminBanner();

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | BannerType>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return banners.filter((b) => {
      if (typeFilter !== "all" && b.type !== typeFilter) return false;
      if (statusFilter === "active" && !b.is_active) return false;
      if (statusFilter === "inactive" && b.is_active) return false;
      if (!term) return true;
      const titles = Object.values(b.translations ?? {}).map((tr) => tr.title ?? "");
      return [b.title ?? "", ...titles].join(" ").toLowerCase().includes(term);
    });
  }, [banners, query, typeFilter, statusFilter]);

  function handleToggle(banner: Banner) {
    toggle.mutate(
      { id: banner.id, isActive: !banner.is_active },
      {
        onSuccess: () => appToast.success(banner.is_active ? "بنر غیرفعال شد." : "بنر فعال شد."),
        onError: (e) => appToast.error(e.message),
      }
    );
  }

  function handleDelete(banner: Banner) {
    if (!window.confirm(`بنر «${banner.title ?? banner.id}» حذف شود؟`)) return;
    remove.mutate(banner.id, {
      onSuccess: () => appToast.success("بنر حذف شد."),
      onError: (e) => appToast.error(e.message),
    });
  }

  /** کلیک دوباره روی همان وضعیت، فیلتر را برمی‌دارد */
  function toggleStatus(status: Exclude<StatusFilter, "all">) {
    setStatusFilter((prev) => (prev === status ? "all" : status));
  }

  const columns = [
    {
      key: "image",
      header: "تصویر",
      render: (r: Banner) =>
        r.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvePublicImageDisplayUrl(uploadedDisplayUrl(r.image_url))}
            alt={r.title ?? "بنر"}
            className="h-10 w-20 rounded-lg object-cover"
          />
        ) : (
          <span className="flex h-10 w-20 items-center justify-center rounded-lg bg-gray-100 text-[10px] text-gray-400 dark:bg-zinc-800">
            بدون تصویر
          </span>
        ),
    },
    {
      key: "title",
      header: t("admin.title"),
      render: (r: Banner) => (
        <div className="min-w-0">
          <p className="truncate font-dana-medium text-zinc-700 dark:text-white">{r.title ?? "—"}</p>
          {r.button_link && (
            <p className="dir-ltr max-w-[12rem] truncate text-[11px] text-gray-400" dir="ltr">
              {r.button_link}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "type",
      header: "نوع بنر",
      render: (r: Banner) => (
        <span className="whitespace-nowrap rounded-lg bg-field px-2 py-1 text-[11px] text-zinc-600 dark:text-gray-300">
          {bannerTypeLabel(r.type)}
        </span>
      ),
    },
    {
      key: "priority",
      header: "اولویت",
      align: "center" as const,
      render: (r: Banner) => <span className="num text-sm">{r.priority}</span>,
    },
    {
      key: "active",
      header: t("admin.active"),
      align: "center" as const,
      render: (r: Banner) => (
        <button
          type="button"
          disabled={toggle.isPending}
          onClick={() => handleToggle(r)}
          className={`rounded-lg border px-2 py-1 text-[11px] transition disabled:opacity-50 ${
            r.is_active
              ? "border-green-300/60 bg-green-100 text-green-700 dark:border-green-400/30 dark:bg-green-400/10 dark:text-green-300"
              : "border-gray-200 bg-gray-100 text-gray-500 dark:border-white/10 dark:bg-zinc-800 dark:text-gray-400"
          }`}
        >
          {r.is_active ? t("admin.active") : t("admin.inactive")}
        </button>
      ),
    },
    {
      key: "actions",
      header: t("common.actions"),
      render: (r: Banner) => (
        <AdminCatalogTableActions
          isEditing={false}
          onSave={() => undefined}
          onCancel={() => undefined}
          onEdit={() => router.push(`/admin/banners/${r.id}/edit`)}
          onDelete={() => handleDelete(r)}
          compactMobile
          nowrap
        />
      ),
    },
  ];

  if (isLoading) {
    return <AdminPanelLoading />;
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.banners")}
        </h2>
        {/* موبایل: متن کوتاه دکمهٔ افزودن */}
        <Link href="/admin/banners/new" className={ADMIN_SECONDARY_ACTION_CLASS}>
          <Icon name="plus" className="h-4 w-4 shrink-0" />
          <span className="lg:hidden">افزودن</span>
          <span className="hidden lg:inline">افزودن بنر</span>
        </Link>
      </div>

      <div className="shrink-0">
        <AdminPanelSearchBar
          value={query}
          onChange={setQuery}
          placeholder="جستجوی عنوان بنر…"
          placeholderMobile="جستجوی بنر…"
          trailing={
            <>
              <button
                type="button"
                aria-pressed={statusFilter === "active"}
                onClick={() => toggleStatus("active")}
                className={`${STATUS_TOGGLE_BASE} ${statusFilter === "active" ? STATUS_TOGGLE_ACTIVE : STATUS_TOGGLE_IDLE}`}
              >
                فعال
              </button>
              <button
                type="button"
                aria-pressed={statusFilter === "inactive"}
                onClick={() => toggleStatus("inactive")}
                className={`${STATUS_TOGGLE_BASE} ${statusFilter === "inactive" ? STATUS_TOGGLE_ACTIVE : STATUS_TOGGLE_IDLE}`}
              >
                غیرفعال
              </button>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as "all" | BannerType)}
                className={FILTER_SELECT_CLASS}
                aria-label="فیلتر نوع بنر"
              >
                <option value="all">همه انواع</option>
                {BANNER_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </>
          }
        />
      </div>

      <AdminListWithScrollbarRail snapOnMobile contentKey={`banners-${filtered.length}`}>
        <DataTable
          columns={columns}
          data={filtered}
          emptyMessage={query || typeFilter !== "all" || statusFilter !== "all" ? "بنری با این فیلترها پیدا نشد." : "هنوز بنری ثبت نشده است."}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          compact
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
