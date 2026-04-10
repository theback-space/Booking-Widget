// Availability Engine - generates bookable time slots
//
// IMPORTANT: This was originally synchronous (SQLite). For Postgres, all DB
// calls must be async. The logic below shows the algorithm — wrap DB calls
// with `await` when integrating with your async Drizzle Postgres instance.
//
// Usage:
//   const slots = await getAvailableSlots("provider-id", "service-id", "2026-04-15", 60);
//   const slots = await getAvailableSlots("any", "service-id", "2026-04-15", 60);

import { db } from "@/lib/db"; // Your Drizzle Postgres instance
import {
  availability,
  availabilityOverrides,
  appointments,
  rooms,
  providers,
  settings,
} from "@/lib/db/schema";
import { eq, and, ne } from "drizzle-orm";
import type { TimeSlot } from "@/types";

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

async function getSetting(key: string, fallback: string): Promise<string> {
  const [row] = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return row?.value ?? fallback;
}

export async function getAvailableSlots(
  providerId: string | "any",
  serviceId: string,
  date: string,
  serviceDuration: number
): Promise<TimeSlot[]> {
  const bufferMinutes = parseInt(await getSetting("buffer_minutes", "15"));
  const slotInterval = parseInt(await getSetting("slot_interval_minutes", "30"));
  const leadHours = parseInt(await getSetting("booking_lead_hours", "2"));

  const dateObj = new Date(date + "T00:00:00");
  const dayOfWeek = dateObj.getDay(); // 0=Sunday

  // Get active providers
  let providerList: { id: string; displayName: string }[];
  if (providerId === "any") {
    providerList = await db
      .select({ id: providers.id, displayName: providers.displayName })
      .from(providers)
      .where(eq(providers.isActive, true));
  } else {
    const rows = await db
      .select({ id: providers.id, displayName: providers.displayName })
      .from(providers)
      .where(and(eq(providers.id, providerId), eq(providers.isActive, true)));
    providerList = rows;
  }

  // Get all active rooms
  const activeRooms = await db
    .select()
    .from(rooms)
    .where(eq(rooms.isActive, true));
  const totalRooms = activeRooms.length;

  // Check if today — filter past slots
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}-${now.getDate().toString().padStart(2, "0")}`;
  const isToday = date === todayStr;
  const currentMinutes = isToday
    ? now.getHours() * 60 + now.getMinutes() + leadHours * 60
    : 0;

  const allSlots: TimeSlot[] = [];

  for (const provider of providerList) {
    // Get recurring availability for this day of week
    const avail = await db
      .select()
      .from(availability)
      .where(
        and(
          eq(availability.providerId, provider.id),
          eq(availability.dayOfWeek, dayOfWeek),
          eq(availability.isActive, true)
        )
      );

    // Check overrides for this specific date
    const overrides = await db
      .select()
      .from(availabilityOverrides)
      .where(
        and(
          eq(availabilityOverrides.providerId, provider.id),
          eq(availabilityOverrides.date, date)
        )
      );

    // If there's a full-day block, skip this provider entirely
    const isFullDayBlocked = overrides.some(
      (o) => o.isBlocked && !o.startTime && !o.endTime
    );
    if (isFullDayBlocked) continue;

    // Build available time windows from recurring schedule
    let windows: { start: number; end: number }[] = avail.map((a) => ({
      start: timeToMinutes(a.startTime),
      end: timeToMinutes(a.endTime),
    }));

    // Apply partial override blocks (e.g., blocked 12:00-13:00)
    for (const override of overrides) {
      if (override.isBlocked && override.startTime && override.endTime) {
        const blockStart = timeToMinutes(override.startTime);
        const blockEnd = timeToMinutes(override.endTime);
        windows = windows.flatMap((w) => {
          if (blockStart >= w.end || blockEnd <= w.start) return [w];
          const result: { start: number; end: number }[] = [];
          if (w.start < blockStart) result.push({ start: w.start, end: blockStart });
          if (w.end > blockEnd) result.push({ start: blockEnd, end: w.end });
          return result;
        });
      }
    }

    // Get existing non-cancelled appointments for this provider on this date
    const existingAppts = await db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.providerId, provider.id),
          eq(appointments.date, date),
          ne(appointments.status, "cancelled")
        )
      );

    // Generate candidate slots
    const totalNeeded = serviceDuration + bufferMinutes;

    for (const window of windows) {
      for (
        let slotStart = window.start;
        slotStart + serviceDuration <= window.end;
        slotStart += slotInterval
      ) {
        // Skip past slots for today
        if (slotStart < currentMinutes) continue;

        const slotEnd = slotStart + serviceDuration;
        const slotEndWithBuffer = slotStart + totalNeeded;

        // Check provider conflict (including buffer after existing appointments)
        const hasProviderConflict = existingAppts.some((appt) => {
          const apptStart = timeToMinutes(appt.startTime);
          const apptEnd = timeToMinutes(appt.endTime) + bufferMinutes;
          return slotStart < apptEnd && slotEndWithBuffer > apptStart;
        });
        if (hasProviderConflict) continue;

        // Check room availability across ALL providers for this time
        const allApptsAtTime = await db
          .select()
          .from(appointments)
          .where(
            and(
              eq(appointments.date, date),
              ne(appointments.status, "cancelled")
            )
          );

        const roomsInUse = new Set<string>();
        for (const appt of allApptsAtTime) {
          if (!appt.roomId) continue;
          const apptStart = timeToMinutes(appt.startTime);
          const apptEnd = timeToMinutes(appt.endTime) + bufferMinutes;
          if (slotStart < apptEnd && slotEnd > apptStart) {
            roomsInUse.add(appt.roomId);
          }
        }

        if (roomsInUse.size >= totalRooms) continue;

        // Find an available room for this slot
        const availableRoom = activeRooms.find((r) => !roomsInUse.has(r.id));

        allSlots.push({
          providerId: provider.id,
          providerName: provider.displayName,
          startTime: minutesToTime(slotStart),
          endTime: minutesToTime(slotEnd),
          roomId: availableRoom?.id,
        });
      }
    }
  }

  // Sort by time
  allSlots.sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  return allSlots;
}
