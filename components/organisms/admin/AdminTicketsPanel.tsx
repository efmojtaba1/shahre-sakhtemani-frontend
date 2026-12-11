"use client";

import { useMemo, useState } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { AdminTicketDetailPanel } from "@/components/organisms/admin/AdminTicketDetailPanel";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useAdminCatalog } from "@/hooks/queries/use-admin-panel";
import {
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { queryKeys } from "@/lib/query/keys";
import {
  filterAdminTickets,
  filterAdminTicketsByStatus,
  filterAdminTicketsByPriority,
  type AdminTicketStatusFilter,
  type AdminTicketStatusSelection,
  type AdminTicketPriorityFilter,
} from "@/lib/admin-ticket-search";
import type { MockTicket } from "@/data/mock-panel-data";

const TICKET_STATUS_FILTERS: AdminTicketStatusFilter[] = [
  "pending",
  "answered",
  "customer_replied",
  "closed",
  "on_hold",
];

/** منوی موبایل: «همه» برای ریست کردن فیلتر وضعیت */
const TICKET_STATUS_MOBILE_FILTERS: AdminTicketStatusSelection[] = [
  "all",
  ...TICKET_STATUS_FILTERS,
];

const TICKET_PRIORITY_FILTERS: AdminTicketPriorityFilter[] = [
  "all",
  "high",
  "medium",
  "low",
];

export function AdminTicketsPanel() {
  const { t, formatDate } = useLocale();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AdminTicketStatusSelection>("pending");
  const [priorityFilter, setPriorityFilter] = useState<AdminTicketPriorityFilter>("all");
  const [selectedTicket, setSelectedTicket] = useState<MockTicket | null>(null);
  const { data: tickets = [], isLoading } = useAdminCatalog<MockTicket>(
    queryKeys.admin.tickets(),
    "/backend/admin/tickets"
  );

  const filteredTickets = useMemo(() => {
    let result = filterAdminTicketsByStatus(tickets, statusFilter);
    result = filterAdminTicketsByPriority(result, priorityFilter);
    result = filterAdminTickets(
      result,
      searchQuery,
      (status) => t(`status.${status}`),
      (priority) => t(`priority.${priority}`)
    );
    return result;
  }, [tickets, searchQuery, statusFilter, priorityFilter, t]);

  function statusFilterLabel(filter: AdminTicketStatusSelection): string {
    if (filter === "all") return t("admin.ticketsFilterAll");
    return t(`status.${filter}`);
  }

  /** کلیک دوباره روی چیپ فعال → دیسلکت (همهٔ تیکت‌ها) */
  function handleStatusFilterChange(filter: AdminTicketStatusSelection) {
    setStatusFilter((prev) => (prev === filter ? "all" : filter));
  }

  function priorityFilterLabel(filter: AdminTicketPriorityFilter): string {
    if (filter === "all") return t("admin.ticketsFilterAll");
    return t(`priority.${filter}`);
  }

  const columns = [
    {
      key: "subject",
      header: t("tickets.subject"),
      align: "start" as const,
      className: "max-w-0 w-[35%] max-lg:px-2",
      render: (r: MockTicket) => (
        <span className="block truncate text-orange-300 cursor-pointer" title={r.subject}>
          {r.subject}
        </span>
      ),
    },
    {
      key: "user_name",
      header: t("tickets.sender"),
      align: "start" as const,
      className: "max-w-0 w-[25%] max-lg:px-2",
      render: (r: MockTicket) => (
        <span className="block truncate text-zinc-700 dark:text-white" title={r.user_name}>
          {r.user_name}
        </span>
      ),
    },
    {
      key: "status",
      header: t("admin.status"),
      align: "center" as const,
      className: "max-lg:px-2",
      render: (r: MockTicket) => <StatusBadge status={r.status} />,
    },
    {
      key: "priority",
      header: t("tickets.priority"),
      align: "center" as const,
      className: "hidden lg:table-cell",
      render: (r: MockTicket) => {
        const key =
          r.priority === "high"
            ? "priority.high"
            : r.priority === "low"
              ? "priority.low"
              : "priority.medium";
        return t(key);
      },
    },
    {
      key: "updated",
      header: t("tickets.updated"),
      align: "start" as const,
      className: "hidden lg:table-cell",
      render: (r: MockTicket) => formatDate(r.updated_at),
    },
  ];

  if (isLoading) {
    return <AdminPanelLoading />;
  }

  if (selectedTicket) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminTicketDetailPanel
          ticket={selectedTicket}
          onBack={() => setSelectedTicket(null)}
        />
      </div>
    );
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.tickets")}
        </h2>
      </div>
      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t("admin.ticketsSearchPlaceholder")}
          trailing={
            <div className="flex items-center gap-1.5">
              <AdminPanelSearchStatusFilters
                filters={TICKET_STATUS_FILTERS}
                mobileFilters={TICKET_STATUS_MOBILE_FILTERS}
                value={statusFilter}
                onChange={handleStatusFilterChange}
                getLabel={statusFilterLabel}
                ariaLabel={t("admin.ticketsStatusFilter")}
                variant="dropdown"
              />
              <div className="hidden lg:block w-px h-5 bg-gray-200 dark:bg-white/15" />
              <AdminPanelSearchStatusFilters
                filters={TICKET_PRIORITY_FILTERS}
                value={priorityFilter}
                onChange={setPriorityFilter}
                getLabel={priorityFilterLabel}
                ariaLabel={t("admin.ticketsPriorityFilter")}
              />
            </div>
          }
        />
      </div>
      <AdminListWithScrollbarRail
        contentKey={`${searchQuery}-${statusFilter}-${priorityFilter}-${filteredTickets.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filteredTickets}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          onRowClick={(row) => setSelectedTicket(row)}
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
