import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { mem } from "@/lib/server/memory-data";
import type { MockTicket, MockTicketMessage } from "@/data/mock-panel-data";

export async function listAllTickets(): Promise<MockTicket[]> {
  if (!isDatabaseEnabled()) return mem.tickets;

  const rows = await prisma.ticket.findMany({
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { user: { select: { name: true } } },
  });

  return rows.map((t) => ({
    id: t.id,
    subject: t.subject,
    user_name: t.user.name,
    status: t.status as MockTicket["status"],
    priority: t.priority as MockTicket["priority"],
    updated_at: t.updatedAt.toISOString().slice(0, 10),
  }));
}

export async function listTicketsForUser(userId: number): Promise<MockTicket[]> {
  if (!isDatabaseEnabled()) return mem.tickets;

  const rows = await prisma.ticket.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: { user: { select: { name: true } } },
  });

  return rows.map((t) => ({
    id: t.id,
    subject: t.subject,
    user_name: t.user.name,
    status: t.status as MockTicket["status"],
    priority: t.priority as MockTicket["priority"],
    updated_at: t.updatedAt.toISOString().slice(0, 10),
  }));
}

export async function getTicketForUser(
  userId: number,
  id: number
): Promise<MockTicket | null> {
  if (!isDatabaseEnabled()) {
    return mem.tickets.find((t) => t.id === id) ?? null;
  }

  const t = await prisma.ticket.findFirst({
    where: { id, userId },
    include: { user: { select: { name: true } } },
  });
  if (!t) return null;
  return {
    id: t.id,
    subject: t.subject,
    user_name: t.user.name,
    status: t.status as MockTicket["status"],
    priority: t.priority as MockTicket["priority"],
    updated_at: t.updatedAt.toISOString().slice(0, 10),
  };
}

export async function listTicketMessages(
  ticketId: number
): Promise<MockTicketMessage[]> {
  if (!isDatabaseEnabled()) {
    return mem.ticketMessages[ticketId] ?? [];
  }

  const rows = await prisma.ticketMessage.findMany({
    where: { ticketId },
    orderBy: { createdAt: "asc" },
  });

  return rows.map((m) => ({
    id: m.id,
    ticket_id: m.ticketId,
    body: m.body,
    is_staff: m.isStaff,
    created_at: m.createdAt.toISOString(),
  }));
}

export async function createTicket(
  userId: number,
  input: { subject: string; body?: string; priority?: string }
): Promise<MockTicket> {
  if (!isDatabaseEnabled()) {
    const ticket: MockTicket = {
      id: Date.now(),
      subject: input.subject,
      status: "open",
      priority: (input.priority as MockTicket["priority"]) ?? "medium",
      user_name: "",
      updated_at: new Date().toISOString().slice(0, 10),
    };
    mem.tickets.unshift(ticket);
    if (input.body) {
      mem.ticketMessages[ticket.id] = [
        {
          id: Date.now(),
          ticket_id: ticket.id,
          body: input.body,
          is_staff: false,
          created_at: new Date().toISOString(),
        },
      ];
    }
    return ticket;
  }

  const t = await prisma.ticket.create({
    data: {
      userId,
      subject: input.subject,
      priority: input.priority ?? "medium",
      messages: input.body
        ? { create: { body: input.body, isStaff: false } }
        : undefined,
    },
  });

  return {
    id: t.id,
    subject: t.subject,
    user_name: "",
    status: t.status as MockTicket["status"],
    priority: t.priority as MockTicket["priority"],
    updated_at: t.updatedAt.toISOString().slice(0, 10),
  };
}

export async function replyTicket(
  userId: number,
  ticketId: number,
  body: string,
  isStaff = false
): Promise<void> {
  if (!isDatabaseEnabled()) {
    const list = mem.ticketMessages[ticketId] ?? [];
    list.push({
      id: Date.now(),
      ticket_id: ticketId,
      body,
      is_staff: isStaff,
      created_at: new Date().toISOString(),
    });
    mem.ticketMessages[ticketId] = list;
    const t = mem.tickets.find((x) => x.id === ticketId);
    if (t) t.updated_at = new Date().toISOString().slice(0, 10);
    return;
  }

  await prisma.ticketMessage.create({
    data: { ticketId, body, isStaff },
  });
  await prisma.ticket.update({
    where: { id: ticketId },
    data: { updatedAt: new Date() },
  });
}
