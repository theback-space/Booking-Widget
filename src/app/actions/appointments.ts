"use server";

import { db } from "@/lib/db";
import {
  appointments,
  clients,
  providers,
  services,
  rooms,
  sessionNotes,
  payments,
} from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { eq, and, like, sql, desc } from "drizzle-orm";

export async function getAppointments(filters?: {
  date?: string;
  providerId?: string;
  status?: string;
}) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const conditions = [];

  if (filters?.date) {
    conditions.push(eq(appointments.date, filters.date));
  }
  if (filters?.providerId) {
    conditions.push(eq(appointments.providerId, filters.providerId));
  }
  if (filters?.status) {
    conditions.push(
      eq(
        appointments.status,
        filters.status as
          | "confirmed"
          | "completed"
          | "cancelled"
          | "no_show"
      )
    );
  }

  // If provider role, restrict to their own appointments
  if (session.user.role === "provider" && session.user.providerId) {
    conditions.push(eq(appointments.providerId, session.user.providerId));
  }

  const rows = await db
    .select({
      id: appointments.id,
      date: appointments.date,
      startTime: appointments.startTime,
      endTime: appointments.endTime,
      status: appointments.status,
      bookingNotes: appointments.bookingNotes,
      cancellationReason: appointments.cancellationReason,
      createdAt: appointments.createdAt,
      updatedAt: appointments.updatedAt,
      client: {
        id: clients.id,
        firstName: clients.firstName,
        lastName: clients.lastName,
        email: clients.email,
        phone: clients.phone,
      },
      provider: {
        id: providers.id,
        displayName: providers.displayName,
      },
      service: {
        id: services.id,
        name: services.name,
        durationMinutes: services.durationMinutes,
        price: services.price,
      },
      room: {
        id: rooms.id,
        name: rooms.name,
      },
    })
    .from(appointments)
    .innerJoin(clients, eq(appointments.clientId, clients.id))
    .innerJoin(providers, eq(appointments.providerId, providers.id))
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .leftJoin(rooms, eq(appointments.roomId, rooms.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(appointments.date), appointments.startTime)
    .all();

  return rows;
}

export async function getAppointmentById(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const row = await db
    .select({
      id: appointments.id,
      date: appointments.date,
      startTime: appointments.startTime,
      endTime: appointments.endTime,
      status: appointments.status,
      bookingNotes: appointments.bookingNotes,
      cancellationReason: appointments.cancellationReason,
      createdAt: appointments.createdAt,
      updatedAt: appointments.updatedAt,
      client: {
        id: clients.id,
        firstName: clients.firstName,
        lastName: clients.lastName,
        email: clients.email,
        phone: clients.phone,
        dateOfBirth: clients.dateOfBirth,
        notes: clients.notes,
      },
      provider: {
        id: providers.id,
        displayName: providers.displayName,
        avatarUrl: providers.avatarUrl,
      },
      service: {
        id: services.id,
        name: services.name,
        durationMinutes: services.durationMinutes,
        price: services.price,
        category: services.category,
      },
      room: {
        id: rooms.id,
        name: rooms.name,
      },
    })
    .from(appointments)
    .innerJoin(clients, eq(appointments.clientId, clients.id))
    .innerJoin(providers, eq(appointments.providerId, providers.id))
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .leftJoin(rooms, eq(appointments.roomId, rooms.id))
    .where(eq(appointments.id, id))
    .get();

  if (!row) return null;

  const notes = await db
    .select()
    .from(sessionNotes)
    .where(eq(sessionNotes.appointmentId, id))
    .get();

  const payment = await db
    .select()
    .from(payments)
    .where(eq(payments.appointmentId, id))
    .get();

  return { ...row, sessionNotes: notes ?? null, payment: payment ?? null };
}

export async function updateAppointmentStatus(
  id: string,
  status: string,
  reason?: string
) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const now = new Date();

  await db
    .update(appointments)
    .set({
      status: status as "confirmed" | "completed" | "cancelled" | "no_show",
      cancellationReason:
        status === "cancelled" ? (reason ?? null) : undefined,
      updatedAt: now,
    })
    .where(eq(appointments.id, id));

  return { success: true };
}

export async function getAppointmentsByDate(date: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  return getAppointments({ date });
}

export async function getTodayStats() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const today = new Date().toISOString().split("T")[0];

  const conditions = [eq(appointments.date, today)];

  // Providers only see their own stats
  if (session.user.role === "provider" && session.user.providerId) {
    conditions.push(eq(appointments.providerId, session.user.providerId));
  }

  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(appointments)
    .where(and(...conditions))
    .get();

  const revenueResult = await db
    .select({ total: sql<number>`coalesce(sum(${payments.amount}), 0)` })
    .from(payments)
    .innerJoin(appointments, eq(payments.appointmentId, appointments.id))
    .where(
      and(
        eq(appointments.date, today),
        eq(payments.status, "succeeded"),
        ...(session.user.role === "provider" && session.user.providerId
          ? [eq(appointments.providerId, session.user.providerId)]
          : [])
      )
    )
    .get();

  return {
    count: countResult?.count ?? 0,
    revenue: revenueResult?.total ?? 0,
  };
}
