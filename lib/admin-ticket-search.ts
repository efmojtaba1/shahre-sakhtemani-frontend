import type { MockTicket } from "@/data/mock-panel-data";
import { normalizeAdminSearchText } from "@/lib/admin-user-search";

export type AdminTicketStatusFilter =
  | "pending"
  | "answered"
  | "customer_replied"
  | "closed"
  | "on_hold";
/** «all» = هیچ‌کدام از چیپ‌های وضعیت انتخاب نشده → همهٔ تیکت‌ها */
export type AdminTicketStatusSelection = AdminTicketStatusFilter | "all";
export type AdminTicketPriorityFilter = "all" | "high" | "medium" | "low";

export function filterAdminTicketsByStatus(
  tickets: MockTicket[],
  statusFilter: AdminTicketStatusSelection
): MockTicket[] {
  if (statusFilter === "all") return tickets;
  return tickets.filter((ticket) => ticket.status === statusFilter);
}

export function filterAdminTicketsByPriority(
  tickets: MockTicket[],
  priorityFilter: AdminTicketPriorityFilter
): MockTicket[] {
  if (priorityFilter === "all") return tickets;
  return tickets.filter((ticket) => ticket.priority === priorityFilter);
}

export function filterAdminTickets(
  tickets: MockTicket[],
  query: string,
  statusLabel?: (status: MockTicket["status"]) => string,
  priorityLabel?: (priority: MockTicket["priority"]) => string
): MockTicket[] {
  const q = normalizeAdminSearchText(query);
  if (!q) return tickets;
  return tickets.filter((ticket) => {
    const statusText = statusLabel?.(ticket.status) ?? "";
    const priorityText = priorityLabel?.(ticket.priority) ?? "";
    const haystack = normalizeAdminSearchText(
      [ticket.subject, ticket.user_name, ticket.status, ticket.priority, statusText, priorityText]
        .filter(Boolean)
        .join(" ")
    );
    return haystack.includes(q);
  });
}
