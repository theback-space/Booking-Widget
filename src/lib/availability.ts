import { db } from "@/lib/db";
import {
  availability,
  availabilityOverrides,
  appointments,
  rooms,
  providers,
  settings,
} from "@/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";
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

function getSetting(key: string, fallback: string): string {
  const row = db.select().from(settings).where(eq(settings.key, key)).get();
  return row?.value ?? fallback;
}

export function getAvailableSlots(
  providerId: string | "any",
  serviceId: string,
  date: string,
  serviceDuration: number
): TimeSlot[] {
  const bufferMinutes = parseInt(getSetting("buffer_minutes", "15"));
  const slotInterval = parseInt(getSetting("slot_interval_minutes", "30"));
  const leadHours = parseInt(getSetting("booking_lead_hours", "2"));

  const dateObj = new Date(date + "T00:00:00");
  const dayOfWeek = dateObj.getDay(); // 0=Sunday

  // Get active providers
  let providerList: { id: string; displayName: string }[];
  if (providerId === "any") {
    providerList = db
      .select({ id: providers.id, displayName: providers.displayName })
      .from(providers)
      .where(eq(providers.isActive, true))
      .all();
  } else {
    const p = db
      .select({ id: providers.id, displayName: providers.displayName })
      .from(providers)
      .where(and(eq(providers.id, providerId), eq(providers.isActive, true)))
      .get();
    providerList = p ? [p] : [];
  }

  // Get all active rooms
  const activeRooms = db
    .select()
    .from(rooms)
    .where(eq(rooms.isActive, true))
    .all();
  const totalRooms = activeRooms.length;

  // Check if today — filter past slots
  const now = new Date();
  const isToday =
    date ===
    `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}-${now.getDate().toString().padStart(2, "0")}`;
  const currentMinutes = isToday
    ? now.getHours() * 60 + now.getMinutes() + leadHours * 60
    : 0;

  const allSlots: TimeSlot[] = [];

  for (const provider of providerList) {
    // Get recurring availability for this day
    const avail = db
      .select()
      .from(availability)
      .where(
        and(
          eq(availability.providerId, provider.id),
          eq(availability.dayOfWeek, dayOfWeek),
          eq(availability.isActive, true)
        )
      )
      .all();

    // Check overrides for this date
    const overrides = db
      .select()
      .from(availabilityOverrides)
      .where(
        and(
          eq(availabilityOverrides.providerId, provider.id),
          eq(availabilityOverrides.date, date)
        )
      )
      .all();

    // If there's a full-day block, skip this provider
    const isFullDayBlocked = overrides.some(
      (o) => o.isBlocked && !o.startTime && !o.endTime
    );
    if (isFullDayBlocked) continue;

    // Build available windows
    let windows: { start: number; end: number }[] = avail.map((a) => ({
      start: timeToMinutes(a.startTime),
      end: timeToMinutes(a.endTime),
    }));

    // Apply partial overrides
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

    // Get existing appointments for this provider on this date
    const existingAppts = db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.providerId, provider.id),
          eq(appointments.date, date),
          sql`${appointments.status} != 'cancelled'`
        )
      )
      .all();

    // Generate candidate slots
    const totalNeeded = serviceDuration + bufferMinutes;

    for (const window of windows) {
      for (
        let slotStart = window.start;
        slotStart + serviceDuration <= window.end;
        slotStart += slotInterval
      ) {
        if (slotStart < currentMinutes) continue;

        const slotEnd = slotStart + serviceDuration;
        const slotEndWithBuffer = slotStart + totalNeeded;

        // Check provider conflicts
        const hasProviderConflict = existingAppts.some((appt) => {
          const apptStart = timeToMinutes(appt.startTime);
          const apptEnd = timeToMinutes(appt.endTime) + bufferMinutes;
          return slotStart < apptEnd && slotEndWithBuffer > apptStart;
        });
        if (hasProviderConflict) continue;

        // Check room availability — get all appointments in ALL rooms for this time
        const allApptsAtTime = db
          .select()
          .from(appointments)
          .where(
            and(
              eq(appointments.date, date),
              sql`${appointments.status} != 'cancelled'`,
              sql`${appointments.roomId} IS NOT NULL`
            )
          )
          .all();

        const roomsInUse = new Set<string>();
        for (const appt of allApptsAtTime) {
          const apptStart = timeToMinutes(appt.startTime);
          const apptEnd = timeToMinutes(appt.endTime) + bufferMinutes;
          if (slotStart < apptEnd && slotEnd > apptStart && appt.roomId) {
            roomsInUse.add(appt.roomId);
          }
        }

        if (roomsInUse.size >= totalRooms) continue;

        // Find an available room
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
