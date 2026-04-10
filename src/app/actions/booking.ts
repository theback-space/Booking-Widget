"use server";

import { db, sqlite } from "@/lib/db";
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
import { eq, and, sql } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { getAvailableSlots } from "@/lib/availability";
import { stripe } from "@/lib/stripe";

export async function getServices() {
  return db
    .select()
    .from(services)
    .where(eq(services.isActive, true))
    .orderBy(services.sortOrder)
    .all();
}

export async function getProviders() {
  return db
    .select()
    .from(providers)
    .where(eq(providers.isActive, true))
    .all();
}

export async function getAvailableSlotsAction(
  providerId: string | "any",
  serviceId: string,
  date: string
) {
  const service = db.select().from(services).where(eq(services.id, serviceId)).get();
  if (!service) return [];
  return getAvailableSlots(providerId, serviceId, date, service.durationMinutes);
}

export async function validateGiftCard(code: string) {
  const card = db
    .select()
    .from(giftCards)
    .where(and(eq(giftCards.code, code.toUpperCase()), eq(giftCards.isActive, true)))
    .get();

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
  const service = db.select().from(services).where(eq(services.id, data.serviceId)).get();
  if (!service) return { success: false, error: "Service not found" };

  const provider = db.select().from(providers).where(eq(providers.id, data.providerId)).get();
  if (!provider) return { success: false, error: "Provider not found" };

  // Re-validate availability atomically
  const slots = getAvailableSlots(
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
    const result = sqlite.transaction(() => {
      // Upsert client
      let client = db
        .select()
        .from(clients)
        .where(eq(clients.email, data.email.toLowerCase()))
        .get();

      if (!client) {
        const clientId = uuid();
        db.insert(clients)
          .values({
            id: clientId,
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email.toLowerCase(),
            phone: data.phone,
            createdAt: now,
            updatedAt: now,
          })
          .run();
        client = db.select().from(clients).where(eq(clients.id, clientId)).get()!;
      } else {
        db.update(clients)
          .set({
            firstName: data.firstName,
            lastName: data.lastName,
            phone: data.phone,
            updatedAt: now,
          })
          .where(eq(clients.id, client.id))
          .run();
      }

      // Auto-assign room
      let roomId = data.roomId;
      if (!roomId) {
        const activeRooms = db.select().from(rooms).where(eq(rooms.isActive, true)).all();
        const bufferMinutes = parseInt(
          db.select().from(settings).where(eq(settings.key, "buffer_minutes")).get()?.value ?? "15"
        );

        const existingAppts = db
          .select()
          .from(appointments)
          .where(
            and(
              eq(appointments.date, data.date),
              sql`${appointments.status} != 'cancelled'`,
              sql`${appointments.roomId} IS NOT NULL`
            )
          )
          .all();

        const startMin = timeToMinutes(data.startTime);
        const endMin = timeToMinutes(data.endTime);

        const roomsInUse = new Set<string>();
        for (const appt of existingAppts) {
          const aStart = timeToMinutes(appt.startTime);
          const aEnd = timeToMinutes(appt.endTime) + bufferMinutes;
          if (startMin < aEnd && endMin > aStart && appt.roomId) {
            roomsInUse.add(appt.roomId);
          }
        }
        const availRoom = activeRooms.find((r) => !roomsInUse.has(r.id));
        roomId = availRoom?.id;
      }

      // Create appointment
      const appointmentId = uuid();
      db.insert(appointments)
        .values({
          id: appointmentId,
          clientId: client.id,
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
        })
        .run();

      // Handle payment
      let giftCardAmountUsed = 0;
      let giftCard = null;
      let stripeAmount = service.price;

      if (data.giftCardId) {
        giftCard = db.select().from(giftCards).where(eq(giftCards.id, data.giftCardId)).get();
        if (giftCard && giftCard.currentBalance > 0) {
          giftCardAmountUsed = Math.min(giftCard.currentBalance, service.price);
          stripeAmount = service.price - giftCardAmountUsed;

          // Deduct from gift card
          db.update(giftCards)
            .set({ currentBalance: giftCard.currentBalance - giftCardAmountUsed })
            .where(eq(giftCards.id, giftCard.id))
            .run();

          // Create transaction
          db.insert(giftCardTransactions)
            .values({
              id: uuid(),
              giftCardId: giftCard.id,
              appointmentId,
              amount: -giftCardAmountUsed,
              type: "redemption",
              note: `Applied to appointment on ${data.date}`,
              createdAt: now,
            })
            .run();
        }
      }

      // Create payment record
      const paymentId = uuid();
      const method = giftCardAmountUsed > 0 && stripeAmount > 0
        ? "split"
        : giftCardAmountUsed > 0
          ? "gift_card"
          : "stripe";

      db.insert(payments)
        .values({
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
        })
        .run();

      return { appointmentId, paymentId, stripeAmount, clientId: client.id };
    })();

    // If fully covered by gift card, return success directly
    if (result.stripeAmount <= 0) {
      return {
        success: true,
        appointmentId: result.appointmentId,
        paymentComplete: true,
      };
    }

    // Create Stripe Checkout session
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

    // Update payment with Stripe session ID
    db.update(payments)
      .set({ stripeSessionId: session.id, updatedAt: now })
      .where(eq(payments.id, result.paymentId))
      .run();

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

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
