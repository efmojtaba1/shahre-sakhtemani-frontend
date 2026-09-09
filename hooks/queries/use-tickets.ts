"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import {
  MOCK_TICKETS,
  MOCK_TICKET_MESSAGES,
  type MockTicket,
  type MockTicketMessage,
} from "@/data/mock-panel-data";

async function fetchTickets(): Promise<MockTicket[]> {
  try {
    const data = await queryFetch<{ data: MockTicket[] }>("/api/user/tickets");
    return data.data?.length ? data.data : MOCK_TICKETS;
  } catch {
    return MOCK_TICKETS;
  }
}

async function fetchTicket(id: string): Promise<MockTicket | null> {
  try {
    const data = await queryFetch<{ data: MockTicket }>(
      `/api/user/tickets/${id}`
    );
    return data.data ?? null;
  } catch {
    return MOCK_TICKETS.find((t) => t.id === Number(id)) ?? null;
  }
}

async function fetchTicketMessages(id: string): Promise<MockTicketMessage[]> {
  try {
    const data = await queryFetch<{ data: MockTicketMessage[] }>(
      `/api/user/tickets/${id}/messages`
    );
    return data.data ?? [];
  } catch {
    return MOCK_TICKET_MESSAGES[Number(id)] ?? [];
  }
}

/**
 * لیست تیکت‌ها
 */
export function useTickets(initialData?: MockTicket[]) {
  return useQuery({
    queryKey: queryKeys.user.tickets(),
    queryFn: fetchTickets,
    initialData,
    staleTime: 60 * 1000,
  });
}

/**
 * جزئیات یک تیکت
 */
export function useTicket(id: string) {
  return useQuery({
    queryKey: queryKeys.user.ticket(id),
    queryFn: () => fetchTicket(id),
    enabled: !!id,
    staleTime: 30 * 1000,
  });
}

/**
 * پیام‌های تیکت
 */
export function useTicketMessages(id: string) {
  return useQuery({
    queryKey: queryKeys.user.ticketMessages(id),
    queryFn: () => fetchTicketMessages(id),
    enabled: !!id,
    staleTime: 15 * 1000,
  });
}

/**
 * ایجاد تیکت جدید
 */
export function useCreateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      subject: string;
      priority: string;
      body: string;
    }) =>
      queryFetch("/api/user/tickets", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.user.tickets() });
    },
  });
}

/**
 * ارسال پاسخ در تیکت
 */
export function useReplyTicket(ticketId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) =>
      queryFetch(`/api/user/tickets/${ticketId}/messages`, {
        method: "POST",
        body: JSON.stringify({ body }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: queryKeys.user.ticketMessages(ticketId),
      });
      qc.invalidateQueries({ queryKey: queryKeys.user.ticket(ticketId) });
      qc.invalidateQueries({ queryKey: queryKeys.user.tickets() });
    },
  });
}
