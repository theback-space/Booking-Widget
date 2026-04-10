// Server Actions: Public Booking Flow
// These run WITHOUT authentication — they power the public /book page.
//
// createBooking() is the main entry point. It:
// 1. Re-validates the slot is still available (prevents double-booking)
// 2. Upserts the client record by email
// 3. Auto-assigns a treatment room
// 4. Handles gift card + Stripe split payments
// 5. Returns a Stripe Checkout URL or immediate success

"use server";

import { db } from "@/lib/db";
import {
  services,
  providers,
  clients,
  appointments,
  payments,
  rooms,
  giftCards,
  giftCardTransactions,
  settings,
} from "@/lib/db/schema";
import { eq, and, ne } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { getAvailableSlots } from "@/lib/availability";
import { stripe } from "@/lib/stripe";

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export async function getServices() {
  return db
    .select()
    .from(services)
    .where(eq(services.isActive, true))
    .orderBy(services.sortOrder);
}

export async function getProviders() {
  return db
    .select()
    .from(providers)
    .where(eq(providers.isActive, true));
}

export async function getAvailableSlotsAction(
  providerId: string | "any",
  serviceId: string,
  date: string
) {
  const [service] = await db.select().from(services).where(eq(services.id, serviceId)).limit(1);
  if (!service) return [];
  return getAvailableSlots(providerId, serviceId, date, service.durationMinutes);
}

export async function validateGiftCard(code: string) {
  const [card] = await db
    .select()
    .from(giftCards)
    .where(and(eq(giftCards.code, code.toUpperCase()), eq(giftCards.isActive, true)))
    .limit(1);

  if (!card) return { valid: false, error: "Invalid gift card code" };
  if (card.expiresAt && card.expiresAt < new Date()) {
    return { valid: false, error: "Gift card has expired" };
  }
  if (card.currentBalance <= 0) {
    return { valid: false, error: "Gift card has no remaining balance" };
  }

  return {
    valid: true,
    id: card.id,
    balance: card.currentBalance,
    code: card.code,
  };
}

export async function createBooking(data: {
  serviceId: string;
  providerId: string;
  date: string;
  startTime: string;
  endTime: string;
  roomId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  notes: string;
  giftCardId?: string;
  giftCardCode?: string;
}) {
  const now = new Date();

  const [service] = await db.select().from(services).where(eq(services.id, data.serviceId)).limit(1);
  if (!service) return { success: false, error: "Service not found" };

  const [provider] = await db.select().from(providers).where(eq(providers.id, data.providerId)).limit(1);
  if (!provider) return { success: false, error: "Provider not found" };

  // Re-validate availability atomically to prevent double-booking
  const slots = await getAvailableSlots(
    data.providerId,
    data.serviceId,
    data.date,
    service.durationMinutes
  );
  const slotExists = slots.some(
    (s) => s.startTime === data.startTime && s.providerId === data.providerId
  );
  if (!slotExists) {
    return { success: false, error: "This time slot is no longer available" };
  }

  try {
    // Use Drizzle Postgres transaction
    const result = await db.transaction(async (tx) => {
      // Upsert client by email
      const [existingClient] = await tx
        .select()
        .from(clients)
        .where(eq(clients.email, data.email.toLowerCase()))
        .limit(1);

      let clientId: string;

      if (!existingClient) {
        clientId = uuid();
        await tx.insert(clients).values({
          id: clientId,
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email.toLowerCase(),
          phone: data.phone,
          createdAt: now,
          updatedAt: now,
        });
      } else {
        clientId = existingClient.id;
        await tx
          .update(clients)
          .set({
            firstName: data.firstName,
            lastName: data.lastName,
            phone: data.phone,
            updatedAt: now,
          })
          .where(eq(clients.id, existingClient.id));
      }

      // Auto-assign room if not specified
      let roomId = data.roomId;
      if (!roomId) {
        const activeRooms = await tx.select().from(rooms).where(eq(rooms.isActive, true));

        const [bufferSetting] = await tx
          .select()
          .from(settings)
          .where(eq(settings.key, "buffer_minutes"))
          .limit(1);
        const bufferMinutes = parseInt(bufferSetting?.value ?? "15");

        const existingAppts = await tx
          .select()
          .from(appointments)
          .where(
            and(
              eq(appointments.date, data.date),
              ne(appointments.status, "cancelled")
            )
          );

        const startMin = timeToMinutes(data.startTime);
        const endMin = timeToMinutes(data.endTime);

        const roomsInUse = new Set<string>();
        for (const appt of existingAppts) {
          if (!appt.roomId) continue;
          const aStart = timeToMinutes(appt.startTime);
          const aEnd = timeToMinutes(appt.endTime) + bufferMinutes;
          if (startMin < aEnd && endMin > aStart) {
            roomsInUse.add(appt.roomId);
          }
        }
        const availRoom = activeRooms.find((r) => !roomsInUse.has(r.id));
        roomId = availRoom?.id;
      }

      // Create appointment
      const appointmentId = uuid();
      await tx.insert(appointments).values({
        id: appointmentId,
        clientId,
        providerId: data.providerId,
        serviceId: data.serviceId,
        roomId: roomId ?? null,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        status: "confirmed",
        bookingNotes: data.notes || null,
        createdAt: now,
        updatedAt: now,
      });

      // Handle payment (gift card + stripe split logic)
      let giftCardAmountUsed = 0;
      let giftCard = null;
      let stripeAmount = service.price;

      if (data.giftCardId) {
        const [card] = await tx.select().from(giftCards).where(eq(giftCards.id, data.giftCardId)).limit(1);
        giftCard = card;

        if (giftCard && giftCard.currentBalance > 0) {
          giftCardAmountUsed = Math.min(giftCard.currentBalance, service.price);
          stripeAmount = service.price - giftCardAmountUsed;

          // Deduct from gift card balance
          await tx
            .update(giftCards)
            .set({ currentBalance: giftCard.currentBalance - giftCardAmountUsed })
            .where(eq(giftCards.id, giftCard.id));

          // Record the transaction
          await tx.insert(giftCardTransactions).values({
            id: uuid(),
            giftCardId: giftCard.id,
            appointmentId,
            amount: -giftCardAmountUsed,
            type: "redemption",
            note: `Applied to appointment on ${data.date}`,
            createdAt: now,
          });
        }
      }

      // Create payment record
      const paymentId = uuid();
      const method =
        giftCardAmountUsed > 0 && stripeAmount > 0
          ? "split"
          : giftCardAmountUsed > 0
            ? "gift_card"
            : "stripe";

      await tx.insert(payments).values({
        id: paymentId,
        appointmentId,
        amount: service.price,
        currency: "usd",
        status: stripeAmount <= 0 ? "succeeded" : "pending",
        giftCardId: giftCard?.id ?? null,
        giftCardAmountUsed: giftCardAmountUsed || null,
        method,
        createdAt: now,
        updatedAt: now,
      });

      return { appointmentId, paymentId, stripeAmount, clientId };
    });

    // If fully covered by gift card, return success directly
    if (result.stripeAmount <= 0) {
      return {
        success: true,
        appointmentId: result.appointmentId,
        paymentComplete: true,
      };
    }

    // Otherwise, create Stripe Checkout session for remaining amount
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: service.name,
              description: `${data.date} at ${data.startTime} with ${provider.displayName}`,
            },
            unit_amount: result.stripeAmount,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${appUrl}/book/confirmation?session_id={CHECKOUT_SESSION_ID}&appointment_id=${result.appointmentId}`,
      cancel_url: `${appUrl}/book?cancelled=true`,
      customer_email: data.email,
      metadata: {
        appointmentId: result.appointmentId,
        paymentId: result.paymentId,
      },
    });

    // Update payment record with Stripe session ID
    await db
      .update(payments)
      .set({ stripeSessionId: session.id, updatedAt: now })
      .where(eq(payments.id, result.paymentId));

    return {
      success: true,
      appointmentId: result.appointmentId,
      checkoutUrl: session.url,
      paymentComplete: false,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Booking failed";
    return { success: false, error: message };
  }
}
