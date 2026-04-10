"use server";

import { db } from "@/lib/db";
import {
  clients,
  appointments,
  providers,
  services,
} from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { eq, or, like, desc } from "drizzle-orm";

export async function getClients(search?: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  if (search && search.trim().length > 0) {
    const term = `%${search.trim()}%`;
    return db
      .select()
      .from(clients)
      .where(
        or(
          like(clients.firstName, term),
          like(clients.lastName, term),
          like(clients.email, term)
        )
      )
      .orderBy(clients.lastName, clients.firstName)
      .all();
  }

  return db
    .select()
    .from(clients)
    .orderBy(clients.lastName, clients.firstName)
    .all();
}

export async function getClientById(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const client = await db
    .select()
    .from(clients)
    .where(eq(clients.id, id))
    .get();

  if (!client) return null;

  const appointmentHistory = await db
    .select({
      id: appointments.id,
      date: appointments.date,
      startTime: appointments.startTime,
      endTime: appointments.endTime,
      status: appointments.status,
      provider: {
        id: providers.id,
        displayName: providers.displayName,
      },
      service: {
        id: services.id,
        name: services.name,
        price: services.price,
      },
    })
    .from(appointments)
    .innerJoin(providers, eq(appointments.providerId, providers.id))
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .where(eq(appointments.clientId, id))
    .orderBy(desc(appointments.date), desc(appointments.startTime))
    .all();

  return { ...client, appointments: appointmentHistory };
}

export async function updateClient(
  id: string,
  data: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    dateOfBirth?: string;
    notes?: string;
  }
) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const now = new Date();

  await db
    .update(clients)
    .set({
      ...data,
      updatedAt: now,
    })
    .where(eq(clients.id, id));

  return { success: true };
}
