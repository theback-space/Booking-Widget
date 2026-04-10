// Server Actions: Business Settings (Admin Only)
// Key-value store for configurable business settings.

"use server";

import { db } from "@/lib/db";
import { settings } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { eq } from "drizzle-orm";

export async function getSettings(): Promise<Record<string, string>> {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const rows = await db.select().from(settings);

  const result: Record<string, string> = {};
  for (const row of rows) {
    result[row.key] = row.value;
  }
  return result;
}

export async function updateSettings(updates: Record<string, string>) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    throw new Error("Unauthorized - admin only");
  }

  const now = new Date();

  for (const [key, value] of Object.entries(updates)) {
    const [existing] = await db
      .select()
      .from(settings)
      .where(eq(settings.key, key))
      .limit(1);

    if (existing) {
      await db
        .update(settings)
        .set({ value, updatedAt: now })
        .where(eq(settings.key, key));
    } else {
      await db.insert(settings).values({ key, value, updatedAt: now });
    }
  }

  return { success: true };
}
