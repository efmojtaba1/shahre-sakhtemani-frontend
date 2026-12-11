"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useEffect, useState } from "react";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ADMIN_PANEL_FADE_OVERLAY_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import {
  ADMIN_REVIEW_USER_BUBBLE_CLASS,
  ADMIN_REVIEW_SHOP_BUBBLE_CLASS,
} from "@/lib/admin-review-bubble-styles";
import { Icon } from "@/components/atoms/Icon";
import { queryFetch } from "@/lib/query/fetcher";
import { useAdminSuppliers } from "@/hooks/queries/use-admin-suppliers";
import type { MockTicket, MockTicketMessage } from "@/data/mock-panel-data";

interface AdminTicketDetailPanelProps {
  ticket: MockTicket;
  onBack: () => void;
}

export function AdminTicketDetailPanel({
  ticket,
  onBack,
}: AdminTicketDetailPanelProps) {
  const { t, formatDate } = useLocale();
  const [messages, setMessages] = useState<MockTicketMessage[]>([]);
  const [loadedTicketId, setLoadedTicketId] = useState<number | null>(null);
  // بارگذاری وقتی است که پیام‌های «این» تیکت هنوز واکشی نشده‌اند —
  // مقدار مشتق (به‌جای setState همگام داخل effect)
  const loading = loadedTicketId !== ticket.id;
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  const { data: suppliers = [] } = useAdminSuppliers();
  const [assignSupplierId, setAssignSupplierId] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [assignMessage, setAssignMessage] = useState("");
  const [assignError, setAssignError] = useState("");

  useEffect(() => {
    let cancelled = false;
    queryFetch<{ data: MockTicketMessage[] }>(
      `/backend/admin/tickets/${ticket.id}/messages`
    )
      .then((res) => {
        if (!cancelled) setMessages(res.data ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadedTicketId(ticket.id);
      });
    return () => {
      cancelled = true;
    };
  }, [ticket.id]);

  async function handleReply() {
    if (!replyText.trim() || sending) return;
    setSending(true);
    try {
      await queryFetch(`/backend/admin/tickets/${ticket.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: replyText.trim() }),
      });
      setReplyText("");
      const res = await queryFetch<{ data: MockTicketMessage[] }>(
        `/backend/admin/tickets/${ticket.id}/messages`
      );
      setMessages(res.data ?? []);
    } catch {
      // silent
    } finally {
      setSending(false);
    }
  }

  async function handleAssign() {
    if (!assignSupplierId || assigning) return;
    setAssigning(true);
    setAssignMessage("");
    setAssignError("");
    try {
      await queryFetch(`/backend/admin/tickets/${ticket.id}/assign`, {
        method: "POST",
        body: JSON.stringify({ supplier_id: Number(assignSupplierId) }),
      });
      setAssignMessage("تیکت به تامین‌کننده ارجاع شد.");
      setAssignSupplierId("");
    } catch (err) {
      setAssignError(err instanceof Error ? err.message : "خطا در ارجاع");
    } finally {
      setAssigning(false);
    }
  }

  const priorityKey =
    ticket.priority === "high"
      ? "priority.high"
      : ticket.priority === "low"
        ? "priority.low"
        : "priority.medium";

  return (
    <div className={`${ADMIN_PANEL_FADE_OVERLAY_CLASS} gap-2`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white truncate">
            {ticket.subject}
          </h2>
          <div className="flex items-center gap-2 mt-1">
            <StatusBadge status={ticket.status} />
            <span className="text-xs font-dana text-gray-500">·</span>
            <span className="text-xs font-dana text-gray-500">{t(priorityKey)}</span>
            <span className="text-xs font-dana text-gray-500">·</span>
            <span className="text-xs font-dana text-gray-500">
              {t("tickets.sender")}: {ticket.user_name}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onBack}
          className={ADMIN_SECONDARY_ACTION_CLASS}
        >
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>

      {ticket.status !== "closed" && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 rounded-xl border border-gray-200/80 px-3 py-2 dark:border-white/10">
          <span className="text-xs font-dana text-gray-500">ارجاع به تامین‌کننده:</span>
          <select
            value={assignSupplierId}
            onChange={(e) => setAssignSupplierId(e.target.value)}
            className="h-9 min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-2 text-xs font-dana text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-white"
          >
            <option value="">انتخاب کنید…</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shop_name || s.full_name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAssign}
            disabled={!assignSupplierId || assigning}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            {assigning ? <AdminLoadingState variant="dots" className="min-h-5" /> : "ارجاع"}
          </button>
          {assignMessage && (
            <span className="text-xs font-dana text-green-600">{assignMessage}</span>
          )}
          {assignError && <span className="text-xs font-dana text-red-500">{assignError}</span>}
        </div>
      )}

      <AdminListWithScrollbarRail
        contentKey={`ticket-detail-${ticket.id}-${messages.length}`}
      >
        <div className="px-4 py-3 sm:px-5 sm:py-4 flex flex-col min-h-full">
          {loading ? (
            <p className="py-10 text-center text-sm font-dana text-gray-500">
              <AdminLoadingState />
            </p>
          ) : messages.length > 0 ? (
            messages.map((msg) => (
              <article
                key={msg.id}
                className="py-4 border-b border-gray-100/80 dark:border-white/5 last:border-0"
              >
                <div className="flex w-full min-w-0 flex-col items-stretch">
                  {/* هدر پیام */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="shrink-0 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-zinc-200 to-zinc-100 dark:from-zinc-600 dark:to-zinc-700 text-zinc-500 dark:text-zinc-300">
                        <Icon
                          name={msg.is_staff ? "shield-check" : "user"}
                          className="w-3.5 h-3.5"
                        />
                      </div>
                      <span className="text-xs font-dana-medium text-zinc-600 dark:text-zinc-300">
                        {msg.is_staff ? t("tickets.support") : ticket.user_name}
                      </span>
                    </div>
                    <time
                      dateTime={msg.created_at}
                      className="text-[11px] font-dana text-gray-400 dark:text-gray-500 tabular-nums whitespace-nowrap"
                    >
                      {formatDate(msg.created_at)}
                    </time>
                  </div>

                  {/* حباب پیام */}
                  <div
                    className={`rounded-2xl px-3.5 py-3 shadow-sm ${
                      msg.is_staff
                        ? `${ADMIN_REVIEW_SHOP_BUBBLE_CLASS} rounded-es-md`
                        : `${ADMIN_REVIEW_USER_BUBBLE_CLASS} rounded-ee-md`
                    }`}
                  >
                    <p className="font-dana text-sm text-zinc-700 dark:text-zinc-200 leading-7">
                      {msg.body}
                    </p>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <p className="py-10 text-center text-sm font-dana text-gray-500">
              {t("tickets.noMessages")}
            </p>
          )}

          {/* فرم پاسخ */}
          {ticket.status !== "closed" && (
            <div className="mt-auto pt-3 flex flex-col gap-2">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.ctrlKey) {
                    e.preventDefault();
                    handleReply();
                  }
                }}
                rows={4}
                placeholder={t("tickets.reply")}
                className="w-full rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-zinc-800 px-4 py-3 text-sm font-dana text-zinc-700 dark:text-white placeholder:text-gray-400 outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 transition-all resize-none"
              />
              <button
                type="button"
                onClick={handleReply}
                disabled={sending || !replyText.trim()}
                className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
              >
                {sending ? <AdminLoadingState variant="dots" className="min-h-6" /> : t("tickets.reply")}
              </button>
            </div>
          )}
        </div>
      </AdminListWithScrollbarRail>
    </div>
  );
}
