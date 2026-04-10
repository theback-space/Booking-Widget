import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

// ─── Users (auth accounts) ───────────────────────────────────────────────────
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role", { enum: ["admin", "provider"] }).notNull().default("provider"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

// ─── Providers (public-facing profiles) ──────────────────────────────────────
export const providers = sqliteTable("providers", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  specialties: text("specialties"), // JSON array
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

// ─── Clients ─────────────────────────────────────────────────────────────────
export const clients = sqliteTable("clients", {
  id: text("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  dateOfBirth: text("date_of_birth"),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

// ─── Services ────────────────────────────────────────────────────────────────
export const services = sqliteTable("services", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  durationMinutes: integer("duration_minutes").notNull(),
  price: integer("price").notNull(), // cents
  category: text("category"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

// ─── Rooms ───────────────────────────────────────────────────────────────────
export const rooms = sqliteTable("rooms", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// ─── Availability (recurring weekly) ─────────────────────────────────────────
export const availability = sqliteTable("availability", {
  id: text("id").primaryKey(),
  providerId: text("provider_id").notNull().references(() => providers.id),
  dayOfWeek: integer("day_of_week").notNull(), // 0=Sunday, 6=Saturday
  startTime: text("start_time").notNull(), // "HH:mm"
  endTime: text("end_time").notNull(), // "HH:mm"
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
});

// ─── Availability Overrides (date-specific) ──────────────────────────────────
export const availabilityOverrides = sqliteTable("availability_overrides", {
  id: text("id").primaryKey(),
  providerId: text("provider_id").notNull().references(() => providers.id),
  date: text("date").notNull(), // "YYYY-MM-DD"
  startTime: text("start_time"),
  endTime: text("end_time"),
  isBlocked: integer("is_blocked", { mode: "boolean" }).notNull().default(false),
  reason: text("reason"),
});

// ─── Appointments ────────────────────────────────────────────────────────────
export const appointments = sqliteTable("appointments", {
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
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

// ─── Session Notes (SOAP) ────────────────────────────────────────────────────
export const sessionNotes = sqliteTable("session_notes", {
  id: text("id").primaryKey(),
  appointmentId: text("appointment_id").notNull().references(() => appointments.id),
  providerId: text("provider_id").notNull().references(() => providers.id),
  subjective: text("subjective"),
  objective: text("objective"),
  assessment: text("assessment"),
  plan: text("plan"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

// ─── Payments ────────────────────────────────────────────────────────────────
export const payments = sqliteTable("payments", {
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
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

// ─── Gift Cards ──────────────────────────────────────────────────────────────
export const giftCards = sqliteTable("gift_cards", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  initialBalance: integer("initial_balance").notNull(), // cents
  currentBalance: integer("current_balance").notNull(), // cents
  purchaserName: text("purchaser_name"),
  purchaserEmail: text("purchaser_email"),
  recipientName: text("recipient_name"),
  recipientEmail: text("recipient_email"),
  expiresAt: integer("expires_at", { mode: "timestamp" }),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// ─── Gift Card Transactions ──────────────────────────────────────────────────
export const giftCardTransactions = sqliteTable("gift_card_transactions", {
  id: text("id").primaryKey(),
  giftCardId: text("gift_card_id").notNull().references(() => giftCards.id),
  appointmentId: text("appointment_id").references(() => appointments.id),
  amount: integer("amount").notNull(), // negative for redemptions
  type: text("type", {
    enum: ["credit", "redemption", "refund"],
  }).notNull(),
  note: text("note"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// ─── Form Templates ──────────────────────────────────────────────────────────
export const formTemplates = sqliteTable("form_templates", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  fields: text("fields").notNull(), // JSON array of field definitions
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

// ─── Form Submissions ────────────────────────────────────────────────────────
export const formSubmissions = sqliteTable("form_submissions", {
  id: text("id").primaryKey(),
  formTemplateId: text("form_template_id").notNull().references(() => formTemplates.id),
  clientId: text("client_id").notNull().references(() => clients.id),
  appointmentId: text("appointment_id").references(() => appointments.id),
  responses: text("responses"), // JSON
  submittedAt: integer("submitted_at", { mode: "timestamp" }),
  token: text("token").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// ─── Settings ────────────────────────────────────────────────────────────────
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});
