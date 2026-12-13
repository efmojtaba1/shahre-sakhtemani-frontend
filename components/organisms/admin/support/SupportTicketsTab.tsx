"use client";

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryFetch } from "@/lib/query/fetcher";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useAdminSuppliers } from "@/hooks/queries/use-admin-suppliers";
import { appToast } from "@/lib/toast";
import { SupportChatLayout, type SupportBubble, type SupportEntry } from "./SupportChatLayout";
import {
  ticketUserName,
  useSupportTickets,
  useTicketMessages,
  type AdminTicket,
} from "./support-data";

/** تب تیکت‌ها — همان چیدمان چت زنده، بدون نشان پیام‌رسان */
export function SupportTicketsTab() {
  const { t } = useLocale();
  const qc = useQueryClient();
  const { tickets, entries, isLoading } = useSupportTickets();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [pinnedSel, setPinnedSel] = useState<SupportEntry | null>(null);
  const [text, setText] = useState("");
  const [supplierId, setSupplierId] = useState("");

  const selected = entries.find((e) => e.key === selectedKey) ?? null;
  const sel = selected ?? (selectedKey ? pinnedSel : null);
  const ticket: AdminTicket | null =
    tickets.find((t) => t.id === sel?.id) ?? (pinnedSel ? (tickets.find((t) => t.id === pinnedSel.id) ?? null) : null);

  const thread = useTicketMessages(sel?.id ?? null);
  const { data: suppliers = [] } = useAdminSuppliers();

  const bubbles = useMemo<SupportBubble[]>(
    () =>
      (thread.data?.data ?? []).map((m) => ({
        key: `t-${m.id}`,
        out: m.is_staff,
        body: m.body,
        at: m.created_at,
        status: m.is_staff ? "sent" : undefined,
      })),
    [thread.data]
  );

  const send = useMutation({
    mutationFn: async () => {
      if (!sel?.id) return;
      await queryFetch(`/backend/admin/tickets/${sel.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: text.trim() }),
      });
    },
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["admin-ticket-messages", sel?.id] });
      qc.invalidateQueries({ queryKey: ["admin-support-tickets"] });
    },
  });

  const assign = useMutation({
    mutationFn: async () => {
      if (!sel?.id || !supplierId) return;
      await queryFetch(`/backend/admin/tickets/${sel.id}/assign`, {
        method: "POST",
        body: JSON.stringify({ supplier_id: Number(supplierId) }),
      });
    },
    onSuccess: () => {
      setSupplierId("");
      appToast.success("تیکت به تامین‌کننده ارجاع شد.");
      qc.invalidateQueries({ queryKey: ["admin-support-tickets"] });
    },
    onError: (err) =>
      appToast.error(err instanceof Error ? err.message : "خطا در ارجاع تیکت"),
  });

  const priorityKey =
    ticket?.priority === "high"
      ? "priority.high"
      : ticket?.priority === "low"
        ? "priority.low"
        : "priority.medium";

  return (
    <SupportChatLayout
      entries={entries}
      entriesLoading={isLoading}
      emptyListText="تیکتی وجود ندارد."
      selectedKey={selectedKey}
      onSelect={(e) => {
        setSelectedKey(e.key);
        setPinnedSel(e);
      }}
      bubbles={bubbles}
      threadLoading={thread.isPending}
      threadError={thread.isError}
      emptyThreadText={t("tickets.noMessages")}
      threadHeader={
        ticket ? (
          <div className="border-b border-border-subtle px-4 py-2.5 dark:border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm font-bold text-ink dark:text-zinc-100">
                {ticket.subject}
              </span>
              <StatusBadge status={ticket.status} />
              <span className="text-[11px] text-ink-muted dark:text-zinc-400">
                {t(priorityKey)}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted dark:text-zinc-400">
              <span>
                {t("tickets.sender")}: {ticketUserName(ticket)}
              </span>
              {ticket.status !== "closed" && (
                <span className="ms-auto flex items-center gap-1">
                  <select
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="h-7 max-w-40 rounded-lg bg-field px-2 text-[11px] text-ink outline-none"
                    aria-label="ارجاع به تامین‌کننده"
                  >
                    <option value="">ارجاع به تامین‌کننده…</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shop_name || s.full_name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => assign.mutate()}
                    disabled={!supplierId || assign.isPending}
                    className="h-7 rounded-lg bg-field px-2 text-[11px] font-bold text-ink hover:bg-surface-muted disabled:opacity-50"
                  >
                    ارجاع
                  </button>
                </span>
              )}
            </div>
          </div>
        ) : null
      }
      composer={{
        value: text,
        onChange: setText,
        onSubmit: () => {
          if (!text.trim() || send.isPending) return;
          send.mutate();
        },
        pending: send.isPending,
        error: send.isError ? (send.error as Error).message : null,
        placeholder: "پاسخ به تیکت…",
      }}
    />
  );
}
