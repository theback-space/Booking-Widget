"use server";

import { db } from "@/lib/db";
import { sessionNotes, appointments } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";

export async function upsertSessionNotes(
  appointmentId: string,
  data: {
    subjective?: string;
    objective?: string;
    assessment?: string;
    plan?: string;
  }
) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const now = new Date();

  // Verify the appointment exists
  const appointment = await db
    .select()
    .from(appointments)
    .where(eq(appointments.id, appointmentId))
    .get();

  if (!appointment) throw new Error("Appointment not found");

  // Providers can only edit notes for their own appointments
  if (
    session.user.role === "provider" &&
    session.user.providerId &&
    appointment.providerId !== session.user.providerId
  ) {
    throw new Error("Forbidden");
  }

  const existing = await db
    .select()
    .from(sessionNotes)
    .where(eq(sessionNotes.appointmentId, appointmentId))
    .get();

  if (existing) {
    await db
      .update(sessionNotes)
      .set({
        subjective: data.subjective ?? existing.subjective,
        objective: data.objective ?? existing.objective,
        assessment: data.assessment ?? existing.assessment,
        plan: data.plan ?? existing.plan,
        updatedAt: now,
      })
      .where(eq(sessionNotes.id, existing.id));

    return { id: existing.id };
  }

  const id = uuid();
  const providerId = session.user.providerId ?? appointment.providerId;

  await db.insert(sessionNotes).values({
    id,
    appointmentId,
    providerId,
    subjective: data.subjective ?? null,
    objective: data.objective ?? null,
    assessment: data.assessment ?? null,
    plan: data.plan ?? null,
    createdAt: now,
    updatedAt: now,
  });

  return { id };
}

export async function getSessionNotes(appointmentId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const notes = await db
    .select()
    .from(sessionNotes)
    .where(eq(sessionNotes.appointmentId, appointmentId))
    .get();

  return notes ?? null;
}
