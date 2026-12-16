"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { AdminCatalogTableActions } from "@/components/molecules/admin/AdminCatalogTableActions";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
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
import { ensureDigitsForLocale } from "@/lib/i18n/format";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
import { appToast } from "@/lib/toast";
import { resolvePublicImageDisplayUrl } from "@/lib/upload/display-url";
import type { Banner, BannerType } from "@/types/models";
import { SelectMenu } from "@/components/molecules/SelectMenu";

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
  const { t, locale } = useLocale();
  const router = useRouter();
  const { data: banners = [], isLoading } = useAdminBanners();
  const toggle = useToggleAdminBanner();
  const remove = useDeleteAdminBanner();

  // بلندترین متن دکمهٔ تغییر وضعیت: متن دکمه عوض می‌شود ولی عرضش نباید تغییر کند
  const toggleActionReserveLabel =
    t("admin.active").length >= t("admin.inactive").length
      ? t("admin.active")
      : t("admin.inactive");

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
        <p className="min-w-0 truncate font-dana-medium text-zinc-700 dark:text-white">{r.title ?? "—"}</p>
      ),
    },
    {
      key: "type",
      header: "نوع بنر",
      render: (r: Banner) => (
        <span className="inline-flex w-40 items-center justify-center whitespace-nowrap rounded-lg bg-field px-2 py-1 text-center text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-gray-300">
          {bannerTypeLabel(r.type)}
        </span>
      ),
    },
    {
      key: "priority",
      header: "اولویت",
      align: "center" as const,
      render: (r: Banner) => <span className="num text-sm">{ensureDigitsForLocale(String(r.priority), locale)}</span>,
    },
    {
      key: "active",
      header: t("admin.active"),
      align: "center" as const,
      render: (r: Banner) => (
        <StatusBadge status={r.is_active ? "active" : "inactive"} />
      ),
    },
    {
      key: "actions",
      header: t("common.actions"),
      align: "center" as const,
      className: "max-lg:w-[40%] max-lg:px-2 lg:w-[28%] lg:min-w-[15rem] lg:px-5",
      render: (r: Banner) => (
        <AdminCatalogTableActions
          isEditing={false}
          onSave={() => undefined}
          onCancel={() => undefined}
          onEdit={() => router.push(`/admin/banners/${r.id}/edit`)}
          onDelete={() => handleDelete(r)}
          extraActions={[
            {
              // بنر فعال «غیرفعال» و بنر غیرفعال «فعال» را نشان می‌دهد
              label: r.is_active ? t("admin.inactive") : t("admin.active"),
              variant: r.is_active ? "warning" : "success",
              reserveLabel: toggleActionReserveLabel,
              disabled: toggle.isPending,
              onClick: () => handleToggle(r),
            },
          ]}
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
              <SelectMenu
                value={typeFilter}
                onChange={(next) => setTypeFilter(next as "all" | BannerType)}
                className={FILTER_SELECT_CLASS}
                ariaLabel="فیلتر نوع بنر"
                options={[
                  { value: "all", label: "همه انواع" },
                  ...BANNER_TYPE_OPTIONS.map((o) => ({
                    value: o.value,
                    label: o.label,
                  })),
                ]}
              />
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
