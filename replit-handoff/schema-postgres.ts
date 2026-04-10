// Database schema for Drizzle ORM with PostgreSQL
// Ported from SQLite — all types converted to native Postgres types

import { pgTable, text, integer, boolean, timestamp, serial } from "drizzle-orm/pg-core";

// ─── Users (auth accounts) ───────────────────────────────────────────────────
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role", { enum: ["admin", "provider"] }).notNull().default("provider"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Providers (public-facing profiles) ──────────────────────────────────────
export const providers = pgTable("providers", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  specialties: text("specialties"), // JSON array stored as text
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Clients ─────────────────────────────────────────────────────────────────
export const clients = pgTable("clients", {
  id: text("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  dateOfBirth: text("date_of_birth"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Services ────────────────────────────────────────────────────────────────
export const services = pgTable("services", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  durationMinutes: integer("duration_minutes").notNull(),
  price: integer("price").notNull(), // cents
  category: text("category"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Rooms ───────────────────────────────────────────────────────────────────
export const rooms = pgTable("rooms", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── Availability (recurring weekly) ─────────────────────────────────────────
export const availability = pgTable("availability", {
  id: text("id").primaryKey(),
  providerId: text("provider_id").notNull().references(() => providers.id),
  dayOfWeek: integer("day_of_week").notNull(), // 0=Sunday, 6=Saturday
  startTime: text("start_time").notNull(), // "HH:mm"
  endTime: text("end_time").notNull(), // "HH:mm"
  isActive: boolean("is_active").notNull().default(true),
});

// ─── Availability Overrides (date-specific) ──────────────────────────────────
export const availabilityOverrides = pgTable("availability_overrides", {
  id: text("id").primaryKey(),
  providerId: text("provider_id").notNull().references(() => providers.id),
  date: text("date").notNull(), // "YYYY-MM-DD"
  startTime: text("start_time"),
  endTime: text("end_time"),
  isBlocked: boolean("is_blocked").notNull().default(false),
  reason: text("reason"),
});

// ─── Appointments ────────────────────────────────────────────────────────────
export const appointments = pgTable("appointments", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull().references(() => clients.id),
  providerId: text("provider_id").notNull().references(() => providers.id),
  serviceId: text("service_id").notNull().references(() => services.id),
  roomId: text("room_id").references(() => rooms.id),
  date: text("date").notNull(), // "YYYY-MM-DD"
  startTime: text("start_time").notNull(), // "HH:mm"
  endTime: text("end_time").notNull(), // "HH:mm"
  status: text("status", {
    enum: ["confirmed", "completed", "cancelled", "no_show"],
  }).notNull().default("confirmed"),
  bookingNotes: text("booking_notes"),
  cancellationReason: text("cancellation_reason"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Session Notes (SOAP) ────────────────────────────────────────────────────
export const sessionNotes = pgTable("session_notes", {
  id: text("id").primaryKey(),
  appointmentId: text("appointment_id").notNull().references(() => appointments.id),
  providerId: text("provider_id").notNull().references(() => providers.id),
  subjective: text("subjective"),
  objective: text("objective"),
  assessment: text("assessment"),
  plan: text("plan"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Payments ────────────────────────────────────────────────────────────────
export const payments = pgTable("payments", {
  id: text("id").primaryKey(),
  appointmentId: text("appointment_id").notNull().references(() => appointments.id),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  stripeSessionId: text("stripe_session_id"),
  amount: integer("amount").notNull(), // cents
  currency: text("currency").notNull().default("usd"),
  status: text("status", {
    enum: ["pending", "succeeded", "failed", "refunded", "held"],
  }).notNull().default("pending"),
  giftCardId: text("gift_card_id"),
  giftCardAmountUsed: integer("gift_card_amount_used"),
  method: text("method", {
    enum: ["stripe", "gift_card", "split"],
  }).notNull().default("stripe"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Gift Cards ──────────────────────────────────────────────────────────────
export const giftCards = pgTable("gift_cards", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  initialBalance: integer("initial_balance").notNull(), // cents
  currentBalance: integer("current_balance").notNull(), // cents
  purchaserName: text("purchaser_name"),
  purchaserEmail: text("purchaser_email"),
  recipientName: text("recipient_name"),
  recipientEmail: text("recipient_email"),
  expiresAt: timestamp("expires_at"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── Gift Card Transactions ──────────────────────────────────────────────────
export const giftCardTransactions = pgTable("gift_card_transactions", {
  id: text("id").primaryKey(),
  giftCardId: text("gift_card_id").notNull().references(() => giftCards.id),
  appointmentId: text("appointment_id").references(() => appointments.id),
  amount: integer("amount").notNull(), // negative for redemptions
  type: text("type", {
    enum: ["credit", "redemption", "refund"],
  }).notNull(),
  note: text("note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── Form Templates ──────────────────────────────────────────────────────────
export const formTemplates = pgTable("form_templates", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  fields: text("fields").notNull(), // JSON array of field definitions
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Form Submissions ────────────────────────────────────────────────────────
export const formSubmissions = pgTable("form_submissions", {
  id: text("id").primaryKey(),
  formTemplateId: text("form_template_id").notNull().references(() => formTemplates.id),
  clientId: text("client_id").notNull().references(() => clients.id),
  appointmentId: text("appointment_id").references(() => appointments.id),
  responses: text("responses"), // JSON
  submittedAt: timestamp("submitted_at"),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── Settings ────────────────────────────────────────────────────────────────
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
