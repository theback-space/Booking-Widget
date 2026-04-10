// Server Actions: Service Management (Admin Only)

"use server";

import { db } from "@/lib/db";
import { services } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";

export async function getAllServices() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  if (session.user.role === "admin") {
    return db.select().from(services).orderBy(services.sortOrder);
  }

  return db
    .select()
    .from(services)
    .where(eq(services.isActive, true))
    .orderBy(services.sortOrder);
}

export async function createService(data: {
  name: string;
  description?: string;
  durationMinutes: number;
  price: number; // in cents
  category?: string;
  sortOrder?: number;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    throw new Error("Unauthorized - admin only");
  }

  const now = new Date();
  const id = uuid();

  await db.insert(services).values({
    id,
    name: data.name,
    description: data.description ?? null,
    durationMinutes: data.durationMinutes,
    price: data.price,
    category: data.category ?? null,
    sortOrder: data.sortOrder ?? 0,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });

  return { id };
}

export async function updateService(
  id: string,
  data: {
    name?: string;
    description?: string;
    durationMinutes?: number;
    price?: number;
    category?: string;
    sortOrder?: number;
  }
) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    throw new Error("Unauthorized - admin only");
  }

  await db
    .update(services)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(services.id, id));

  return { success: true };
}

export async function toggleServiceActive(id: string) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    throw new Error("Unauthorized - admin only");
  }

  const [existing] = await db.select().from(services).where(eq(services.id, id)).limit(1);
  if (!existing) throw new Error("Service not found");

  await db
    .update(services)
    .set({ isActive: !existing.isActive, updatedAt: new Date() })
    .where(eq(services.id, id));

  return { isActive: !existing.isActive };
}
