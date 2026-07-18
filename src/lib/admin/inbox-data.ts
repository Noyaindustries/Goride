import {
  AvailabilityAlertStatus,
  ContactLeadStatus,
  DataRequestStatus,
  SupportThreadStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type AdminContactLeadRow = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  fleetSize: string | null;
  type: string;
  status: string;
  source: string;
  adminNotes: string | null;
  createdAt: string;
  handledAt: string | null;
  handledByEmail: string | null;
};

export type AdminSupportThreadRow = {
  id: string;
  locale: string;
  mode: string;
  status: string;
  userName: string | null;
  userEmail: string | null;
  messageCount: number;
  lastMessage: string | null;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminSupportMessageRow = {
  id: string;
  role: string;
  content: string;
  source: string | null;
  createdAt: string;
};

export type AdminDataRequestRow = {
  id: string;
  type: string;
  status: string;
  userName: string;
  userEmail: string;
  requestedAt: string;
  completedAt: string | null;
};

export type AdminAvailabilityAlertRow = {
  id: string;
  userName: string;
  userEmail: string;
  city: string | null;
  category: string | null;
  startDate: string | null;
  endDate: string | null;
  maxPrice: number | null;
  status: string;
  createdAt: string;
};

export type AdminInboxPayload = {
  counts: {
    contactNew: number;
    supportOpen: number;
    gdprPending: number;
    alertsActive: number;
    totalAttention: number;
  };
  contactLeads: AdminContactLeadRow[];
  supportThreads: AdminSupportThreadRow[];
  dataRequests: AdminDataRequestRow[];
  availabilityAlerts: AdminAvailabilityAlertRow[];
};

export async function fetchAdminInbox(): Promise<AdminInboxPayload> {
  const [contactLeads, supportThreads, dataRequests, availabilityAlerts] = await Promise.all([
    prisma.contactLead.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.supportThread.findMany({
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        user: { select: { name: true, email: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
        _count: { select: { messages: true } },
      },
    }),
    prisma.dataSubjectRequest.findMany({
      orderBy: { requestedAt: "desc" },
      take: 100,
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.availabilityAlert.findMany({
      where: { status: { in: [AvailabilityAlertStatus.active, AvailabilityAlertStatus.notified] } },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { user: { select: { name: true, email: true } } },
    }),
  ]);

  const contactNew = contactLeads.filter((l) => l.status === ContactLeadStatus.new).length;
  const supportOpen = supportThreads.filter(
    (t) =>
      t.status === SupportThreadStatus.open || t.status === SupportThreadStatus.human_requested,
  ).length;
  const gdprPending = dataRequests.filter((r) => r.status === DataRequestStatus.pending).length;
  const alertsActive = availabilityAlerts.length;

  return {
    counts: {
      contactNew,
      supportOpen,
      gdprPending,
      alertsActive,
      totalAttention: contactNew + supportOpen + gdprPending,
    },
    contactLeads: contactLeads.map((l) => ({
      id: l.id,
      name: l.name,
      email: l.email,
      company: l.company,
      fleetSize: l.fleetSize,
      type: l.type,
      status: l.status,
      source: l.source,
      adminNotes: l.adminNotes,
      createdAt: l.createdAt.toISOString(),
      handledAt: l.handledAt?.toISOString() ?? null,
      handledByEmail: l.handledByEmail,
    })),
    supportThreads: supportThreads.map((t) => {
      const last = t.messages[0];
      return {
        id: t.id,
        locale: t.locale,
        mode: t.mode,
        status: t.status,
        userName: t.user?.name ?? null,
        userEmail: t.user?.email ?? null,
        messageCount: t._count.messages,
        lastMessage: last?.content ?? null,
        lastMessageAt: last?.createdAt.toISOString() ?? null,
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
      };
    }),
    dataRequests: dataRequests.map((r) => ({
      id: r.id,
      type: r.type,
      status: r.status,
      userName: r.user.name,
      userEmail: r.user.email,
      requestedAt: r.requestedAt.toISOString(),
      completedAt: r.completedAt?.toISOString() ?? null,
    })),
    availabilityAlerts: availabilityAlerts.map((a) => ({
      id: a.id,
      userName: a.user.name,
      userEmail: a.user.email,
      city: a.city,
      category: a.category,
      startDate: a.startDate,
      endDate: a.endDate,
      maxPrice: a.maxPrice,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

export async function fetchSupportThreadMessages(
  threadId: string,
): Promise<AdminSupportMessageRow[]> {
  const messages = await prisma.supportMessage.findMany({
    where: { threadId },
    orderBy: { createdAt: "asc" },
  });
  return messages.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
    source: m.source,
    createdAt: m.createdAt.toISOString(),
  }));
}
