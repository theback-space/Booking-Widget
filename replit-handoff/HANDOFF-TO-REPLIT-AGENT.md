# Booking Widget Handoff for Replit Agent

## What This Is

Pre-built booking system logic for a **massage/wellness studio**. This code was developed outside Replit and needs to be **adapted into an existing Replit site**. The business logic, schema, and booking flow are production-ready. The infrastructure layer (database, auth) needs to be swapped for Replit-compatible alternatives.

---

## Architecture Overview

```
Public Booking Flow (no auth):
  /book -> 5-step wizard -> Stripe Checkout -> /book/confirmation

Provider Dashboard (auth required):
  /dashboard -> appointments, clients, calendar, SOAP notes, services, rooms, availability, gift cards, reports, settings

Auth:
  /login -> NextAuth credentials -> JWT sessions -> role-based access (admin | provider)
```

---

## CRITICAL: What to Change for Replit

### 1. Database: SQLite -> PostgreSQL

The schema is in `schema-postgres.ts`. It's a direct port from SQLite Drizzle to **Postgres Drizzle**.

**Why:** SQLite uses `better-sqlite3` (native module, won't compile on Replit) and stores data on the filesystem (ephemeral on Replit).

**Use:** Replit's built-in PostgreSQL, or Neon/Supabase/Turso.

Replace:
- `drizzle-orm/better-sqlite3` -> `drizzle-orm/node-postgres` (or `drizzle-orm/neon-http`)
- `better-sqlite3` -> `pg` (or `@neondatabase/serverless`)
- `sqliteTable` -> `pgTable`
- `integer("x", { mode: "boolean" })` -> `boolean("x")`
- `integer("x", { mode: "timestamp" })` -> `timestamp("x")`
- Synchronous `.get()` / `.all()` / `.run()` -> async `await` everywhere

### 2. Password Hashing: bcryptjs is OK

`bcryptjs` (pure JS) works on Replit. Do NOT use `bcrypt` (native). Already using `bcryptjs` in this code.

### 3. SQLite Transactions

The booking action uses `sqlite.transaction(() => { ... })()` (synchronous). For Postgres, use:
```ts
await db.transaction(async (tx) => { ... })
```

### 4. Environment Variables

Set these in Replit Secrets:
```
DATABASE_URL=postgresql://...
AUTH_SECRET=<random-32-char-string>
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_APP_URL=https://your-app.replit.app
```

---

## Files in This Package

| File | What It Is | Integration Notes |
|------|-----------|-------------------|
| `schema-postgres.ts` | Full DB schema (13 tables) ported to Postgres | Drop-in for `src/lib/db/schema.ts` |
| `seed-postgres.ts` | Seed script with test data | Run once after DB setup |
| `availability.ts` | Slot generation engine | Core logic - make all DB calls async |
| `booking-actions.ts` | Server actions for public booking | The booking flow brain |
| `appointment-actions.ts` | Dashboard appointment management | Role-based access built in |
| `service-actions.ts` | Service CRUD (admin only) | Ready to use |
| `client-actions.ts` | Client management + history | Ready to use |
| `gift-card-actions.ts` | Gift card system | Full lifecycle management |
| `session-notes-actions.ts` | SOAP notes for providers | Provider access control |
| `settings-actions.ts` | Business settings CRUD | Key-value store pattern |
| `types.ts` | All TypeScript types | No changes needed |
| `auth-config.ts` | NextAuth v5 config | Wire into your existing auth or use as-is |
| `middleware.ts` | Route protection | Adapt paths to your app |
| `booking-wizard.tsx` | 5-step booking UI (React) | Client component, uses shadcn/ui |
| `stripe-setup.ts` | Stripe client init | 2 lines, just needs env var |

---

## Database Schema Summary

**13 tables** covering the full booking lifecycle:

- `users` - Auth accounts (admin/provider roles)
- `providers` - Public profiles with bio, specialties, avatar
- `clients` - Customer info (upserted by email on booking)
- `services` - Massage types with duration + price (in cents)
- `rooms` - Treatment rooms with availability tracking
- `availability` - Recurring weekly schedule blocks per provider
- `availability_overrides` - Date-specific blocks/custom hours
- `appointments` - The core booking record
- `session_notes` - SOAP notes (Subjective/Objective/Assessment/Plan)
- `payments` - Stripe + gift card payment tracking
- `gift_cards` - Gift card management with balance
- `gift_card_transactions` - Credit/redemption/refund history
- `form_templates` + `form_submissions` - Dynamic intake forms
- `settings` - Key-value business configuration

---

## Key Business Logic Highlights

### Availability Engine (`availability.ts`)
This is the most complex piece. It:
1. Loads recurring weekly availability for the provider (or all providers if "any")
2. Applies date-specific overrides (full-day blocks, partial blocks)
3. Generates candidate time slots at configurable intervals (default 30 min)
4. Filters out conflicts with existing appointments (including buffer time)
5. Checks room availability across ALL providers
6. Filters past slots if booking for today
7. Auto-assigns an available room to each slot

**Configurable via settings table:**
- `buffer_minutes` (default 15) - gap between appointments
- `slot_interval_minutes` (default 30) - booking granularity
- `booking_lead_hours` (default 2) - minimum advance notice

### Booking Flow (`booking-actions.ts`)
The `createBooking` function handles:
1. Re-validates slot availability (prevents double-booking)
2. Upserts client by email (creates or updates)
3. Auto-assigns a room with conflict detection
4. Handles gift card redemption with balance tracking
5. Creates payment record (stripe / gift_card / split)
6. If gift card covers full amount -> immediate success
7. If card payment needed -> creates Stripe Checkout session
8. Everything runs in a DB transaction for atomicity

### Payment Split Logic
- Full gift card: payment status = "succeeded", no Stripe
- Full Stripe: creates Stripe Checkout, redirects to payment
- Split: deducts gift card first, Stripe for remainder
- Gift card transactions are tracked with full audit trail

### Auth & Authorization
- JWT-based sessions via NextAuth v5
- Two roles: `admin` (full access) and `provider` (own data only)
- Providers can only see/edit their own appointments and SOAP notes
- Admin sees everything
- Public booking routes require no auth

---

## Booking Wizard UI Steps

1. **Service Selection** - Shows active services sorted by `sortOrder`, displays price and duration
2. **Provider Selection** - "Any Available" option or specific provider, shows bio and specialties
3. **Date & Time** - Calendar date picker + time slot grid, calls availability engine
4. **Client Info** - Name, email, phone, notes, optional gift card code validation
5. **Review & Payment** - Summary of booking, gift card application, Stripe Checkout redirect

State managed via `useReducer` with typed actions. Changing service/provider resets downstream selections.

---

## What's NOT Built (Needs Finishing)

These dashboard features have UI shells but missing or incomplete API routes:

1. **Availability Management** - UI exists, needs API endpoints for CRUD on recurring availability and date overrides
2. **Room Management** - UI exists, needs CRUD API endpoints
3. **Reports Page** - UI exists, needs `/api/reports` endpoint with date range filtering
4. **Forms Management** - UI exists, needs API for template CRUD and submission viewing
5. **Stripe Webhooks** - No `/api/webhooks/stripe` route to handle payment confirmations
6. **Email Notifications** - Schema supports it, no sending logic implemented
7. **Embed Mode** - `/embed` route exists but not fully built

---

## Test Credentials (from seed)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@studio.com | admin123 |
| Provider | sarah@studio.com | provider123 |
| Provider | mike@studio.com | provider123 |

---

## Dependencies Needed

```json
{
  "drizzle-orm": "^0.45.0",
  "drizzle-kit": "^0.31.0",
  "pg": "^8.13.0",
  "next-auth": "5.0.0-beta.25",
  "bcryptjs": "^2.4.3",
  "stripe": "^22.0.0",
  "uuid": "^11.1.0",
  "date-fns": "^4.1.0",
  "zod": "^3.24.2"
}
```

Plus `@types/bcryptjs`, `@types/uuid`, `@types/pg` for TypeScript.

UI components use shadcn/ui (Tailwind CSS based). Install via `npx shadcn@latest add [component]`.
