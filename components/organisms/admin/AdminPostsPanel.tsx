"use client";

import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useAdminCatalog } from "@/hooks/queries/use-admin-panel";
import { ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { queryKeys } from "@/lib/query/keys";
import type { MockBlogPost } from "@/data/mock-panel-data";

export function AdminPostsPanel() {
  const { t } = useLocale();
  const { data: posts = [], isLoading } = useAdminCatalog<MockBlogPost>(
    queryKeys.admin.posts(),
    "/backend/admin/posts"
  );

  const columns = [
    { key: "title", header: t("admin.title"), render: (r: MockBlogPost) => r.title },
    {
      key: "status",
      header: t("admin.status"),
      render: (r: MockBlogPost) => r.status,
    },
  ];

  if (isLoading) {
    return <p className="font-dana text-gray-500">{t("common.loading")}</p>;
  }

  return (
    <div className={ADMIN_SIDEBAR_MATCH_STACK_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.posts")}
        </h2>
      </div>
      <AdminListWithScrollbarRail contentKey={`posts-${posts.length}`}>
        <DataTable
          columns={columns}
          data={posts}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
