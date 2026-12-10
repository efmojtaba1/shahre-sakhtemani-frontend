"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryFetch } from "@/lib/query/fetcher";

interface ChatUser {
  id: number;
  name?: string;
  display_name?: string;
  first_name?: string;
  last_name?: string;
  mobile?: string;
}
interface Conversation {
  user_id: number;
  user?: ChatUser | null;
  unread: number;
  last_message?: string | null;
  last_at?: string | null;
}
interface ChatMsg {
  id: number;
  body: string;
  sender_role: "user" | "admin" | string;
  created_at?: string;
}

const nameOf = (u?: ChatUser | null) => {
  const full = [u?.first_name, u?.last_name].filter(Boolean).join(" ");
  return u?.display_name ?? (full || u?.name) ?? `کاربر #${u?.id ?? "?"}`;
};

const timeOf = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("fa-IR") : "";

/** ادمین — چت زنده با کاربران (/admin/chats) */
export function AdminChatsPanel() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<number | null>(null);
  const [text, setText] = useState("");

  const { data: chats = [], isLoading } = useQuery({
    queryKey: ["admin-chats"],
    queryFn: async () =>
      (await queryFetch<{ data: Conversation[] }>("/backend/admin/chats")).data ?? [],
    refetchInterval: 30_000,
  });

  const { data: thread } = useQuery({
    queryKey: ["admin-chat", selected],
    queryFn: () =>
      queryFetch<{ data: ChatMsg[]; user?: ChatUser }>(
        `/backend/admin/chats/${selected}`
      ),
    enabled: selected != null,
    refetchInterval: 15_000,
  });

  const send = useMutation({
    mutationFn: () =>
      queryFetch(`/backend/admin/chats/${selected}`, {
        method: "POST",
        body: JSON.stringify({ body: text.trim() }),
      }),
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["admin-chat", selected] });
      qc.invalidateQueries({ queryKey: ["admin-chats"] });
    },
  });

  const selectedChat = chats.find((c) => c.user_id === selected);

  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      {/* conversations */}
      <div className="w-full shrink-0 rounded-2xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)] lg:w-80">
        <div className="border-b border-gray-100 px-4 py-3">
          <h2 className="text-sm font-bold text-ink">مکالمه‌ها</h2>
        </div>
        <div className="max-h-[65vh] overflow-y-auto p-2">
          {isLoading ? (
            <div className="h-20 animate-pulse rounded-xl bg-surface-lavender/50" />
          ) : chats.length === 0 ? (
            <p className="p-4 text-center text-xs text-ink-muted">مکالمه‌ای وجود ندارد</p>
          ) : (
            chats.map((c) => (
              <button
                key={c.user_id}
                onClick={() => setSelected(c.user_id)}
                className={`mb-1 flex w-full flex-col gap-1 rounded-xl px-3 py-2 text-right transition-colors ${
                  selected === c.user_id ? "bg-field" : "hover:bg-surface-muted"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-ink">{nameOf(c.user)}</span>
                  {c.unread > 0 && (
                    <span className="badge-center rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {c.unread}
                    </span>
                  )}
                </span>
                <span className="truncate text-[11px] text-ink-muted">{c.last_message ?? "—"}</span>
                <span className="num text-[10px] text-ink-faint">{timeOf(c.last_at)}</span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* thread */}
      <div className="flex min-h-[50vh] flex-1 flex-col rounded-2xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <h2 className="text-sm font-bold text-ink">
            {selected == null ? "یک مکالمه را انتخاب کنید" : nameOf(selectedChat?.user)}
          </h2>
          {selectedChat?.user?.mobile && (
            <span className="num text-[11px] text-ink-muted">{selectedChat.user.mobile}</span>
          )}
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {selected == null ? (
            <p className="py-10 text-center text-xs text-ink-muted">از فهرست سمت راست انتخاب کنید</p>
          ) : !thread?.data?.length ? (
            <p className="py-10 text-center text-xs text-ink-muted">پیامی ندارد</p>
          ) : (
            thread.data.map((m) => (
              <div
                key={m.id}
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-6 ${
                  m.sender_role === "admin"
                    ? "ms-auto bg-brand text-white"
                    : "me-auto bg-surface-muted text-ink-secondary"
                }`}
              >
                <p className="whitespace-pre-line">{m.body}</p>
                <span className="num mt-1 block text-[10px] opacity-70">{timeOf(m.created_at)}</span>
              </div>
            ))
          )}
        </div>

        <div className="flex gap-2 border-t border-gray-100 p-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && text.trim() && selected != null) send.mutate();
            }}
            disabled={selected == null}
            placeholder="پاسخ ادمین…"
            className="h-10 flex-1 rounded-xl bg-field px-3 text-sm outline-none disabled:opacity-60"
          />
          <button
            onClick={() => send.mutate()}
            disabled={selected == null || send.isPending || !text.trim()}
            className="h-10 rounded-xl bg-brand px-5 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {send.isPending ? "…" : "ارسال"}
          </button>
        </div>
        {send.isError && <p className="px-3 pb-3 text-xs text-danger">ارسال نشد — دوباره تلاش کنید</p>}
      </div>
    </div>
  );
}
