"use server";

import { db } from "@/lib/db";
import { giftCards, giftCardTransactions } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { eq, sql } from "drizzle-orm";
import { v4 as uuid } from "uuid";

function generateGiftCardCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 16; i++) {
    if (i > 0 && i % 4 === 0) code += "-";
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function getGiftCards() {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    throw new Error("Unauthorized - admin only");
  }

  const rows = await db
    .select({
      id: giftCards.id,
      code: giftCards.code,
      initialBalance: giftCards.initialBalance,
      currentBalance: giftCards.currentBalance,
      purchaserName: giftCards.purchaserName,
      purchaserEmail: giftCards.purchaserEmail,
      recipientName: giftCards.recipientName,
      recipientEmail: giftCards.recipientEmail,
      expiresAt: giftCards.expiresAt,
      isActive: giftCards.isActive,
      createdAt: giftCards.createdAt,
      transactionCount: sql<number>`(
        select count(*) from gift_card_transactions
        where gift_card_transactions.gift_card_id = ${giftCards.id}
      )`,
    })
    .from(giftCards)
    .orderBy(giftCards.createdAt)
    .all();

  return rows;
}

export async function createGiftCard(data: {
  initialBalance: number;
  purchaserName?: string;
  purchaserEmail?: string;
  recipientName?: string;
  recipientEmail?: string;
  expiresAt?: string;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    throw new Error("Unauthorized - admin only");
  }

  const now = new Date();
  const id = uuid();
  const code = generateGiftCardCode();

  await db.insert(giftCards).values({
    id,
    code,
    initialBalance: data.initialBalance,
    currentBalance: data.initialBalance,
    purchaserName: data.purchaserName ?? null,
    purchaserEmail: data.purchaserEmail ?? null,
    recipientName: data.recipientName ?? null,
    recipientEmail: data.recipientEmail ?? null,
    expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
    isActive: true,
    createdAt: now,
  });

  // Record the initial credit transaction
  await db.insert(giftCardTransactions).values({
    id: uuid(),
    giftCardId: id,
    amount: data.initialBalance,
    type: "credit",
    note: "Initial balance",
    createdAt: now,
  });

  return { id, code };
}

export async function getGiftCardTransactions(giftCardId: string) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    throw new Error("Unauthorized - admin only");
  }

  return db
    .select()
    .from(giftCardTransactions)
    .where(eq(giftCardTransactions.giftCardId, giftCardId))
    .orderBy(giftCardTransactions.createdAt)
    .all();
}

export async function addCredit(
  giftCardId: string,
  amount: number,
  note: string
) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    throw new Error("Unauthorized - admin only");
  }

  const card = await db
    .select()
    .from(giftCards)
    .where(eq(giftCards.id, giftCardId))
    .get();

  if (!card) throw new Error("Gift card not found");

  const now = new Date();

  await db
    .update(giftCards)
    .set({
      currentBalance: card.currentBalance + amount,
    })
    .where(eq(giftCards.id, giftCardId));

  await db.insert(giftCardTransactions).values({
    id: uuid(),
    giftCardId,
    amount,
    type: "credit",
    note,
    createdAt: now,
  });

  return { currentBalance: card.currentBalance + amount };
}
