import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { v4 as uuid } from "uuid";
import { hashSync } from "bcryptjs";
import * as schema from "./schema";
import path from "path";
import fs from "fs";

const dbPath = path.join(process.cwd(), "data", "booking.db");
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite, { schema });

const now = new Date();

// Create tables from SQL
const migrationPath = path.join(process.cwd(), "drizzle");
if (fs.existsSync(migrationPath)) {
  const sqlFiles = fs.readdirSync(migrationPath).filter((f) => f.endsWith(".sql")).sort();
  for (const file of sqlFiles) {
    const sql = fs.readFileSync(path.join(migrationPath, file), "utf-8");
    sqlite.exec(sql);
  }
}

console.log("Seeding database...");

// Users
const adminId = uuid();
const provider1UserId = uuid();
const provider2UserId = uuid();

db.insert(schema.users).values([
  {
    id: adminId,
    email: "admin@studio.com",
    passwordHash: hashSync("admin123", 10),
    name: "Studio Admin",
    role: "admin",
    createdAt: now,
    updatedAt: now,
  },
  {
    id: provider1UserId,
    email: "sarah@studio.com",
    passwordHash: hashSync("provider123", 10),
    name: "Sarah Johnson",
    role: "provider",
    createdAt: now,
    updatedAt: now,
  },
  {
    id: provider2UserId,
    email: "mike@studio.com",
    passwordHash: hashSync("provider123", 10),
    name: "Mike Chen",
    role: "provider",
    createdAt: now,
    updatedAt: now,
  },
]).run();

// Providers
const provider1Id = uuid();
const provider2Id = uuid();

db.insert(schema.providers).values([
  {
    id: provider1Id,
    userId: provider1UserId,
    displayName: "Sarah Johnson",
    bio: "Licensed Massage Therapist with 10+ years of experience specializing in deep tissue and sports massage.",
    specialties: JSON.stringify(["Deep Tissue", "Sports Massage", "Swedish"]),
    isActive: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: provider2Id,
    userId: provider2UserId,
    displayName: "Mike Chen",
    bio: "Certified bodyworker focusing on relaxation, prenatal, and hot stone massage therapy.",
    specialties: JSON.stringify(["Swedish", "Hot Stone", "Prenatal"]),
    isActive: true,
    createdAt: now,
    updatedAt: now,
  },
]).run();

// Services
const serviceIds = {
  swedish60: uuid(),
  swedish90: uuid(),
  deepTissue60: uuid(),
  deepTissue90: uuid(),
  hotStone: uuid(),
};

db.insert(schema.services).values([
  {
    id: serviceIds.swedish60,
    name: "Swedish Massage - 60 min",
    description: "A classic full-body massage using long, flowing strokes to promote relaxation and improve circulation.",
    durationMinutes: 60,
    price: 9500,
    category: "Swedish",
    isActive: true,
    sortOrder: 1,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: serviceIds.swedish90,
    name: "Swedish Massage - 90 min",
    description: "Extended Swedish massage for deeper relaxation and full-body tension relief.",
    durationMinutes: 90,
    price: 13500,
    category: "Swedish",
    isActive: true,
    sortOrder: 2,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: serviceIds.deepTissue60,
    name: "Deep Tissue Massage - 60 min",
    description: "Targets chronic muscle tension using slow, deep strokes and focused pressure.",
    durationMinutes: 60,
    price: 11000,
    category: "Deep Tissue",
    isActive: true,
    sortOrder: 3,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: serviceIds.deepTissue90,
    name: "Deep Tissue Massage - 90 min",
    description: "Extended deep tissue session for comprehensive muscle tension and pain relief.",
    durationMinutes: 90,
    price: 15500,
    category: "Deep Tissue",
    isActive: true,
    sortOrder: 4,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: serviceIds.hotStone,
    name: "Hot Stone Massage - 75 min",
    description: "Heated basalt stones combined with massage techniques for deep muscle relaxation.",
    durationMinutes: 75,
    price: 13000,
    category: "Specialty",
    isActive: true,
    sortOrder: 5,
    createdAt: now,
    updatedAt: now,
  },
]).run();

// Rooms
const room1Id = uuid();
const room2Id = uuid();
const room3Id = uuid();

db.insert(schema.rooms).values([
  { id: room1Id, name: "Serenity Suite", description: "Large room with ambient lighting and sound system", isActive: true, createdAt: now },
  { id: room2Id, name: "Tranquility Room", description: "Cozy room with heated table", isActive: true, createdAt: now },
  { id: room3Id, name: "Harmony Room", description: "Standard treatment room", isActive: true, createdAt: now },
]).run();

// Availability (Mon-Sat for both providers)
const availEntries: typeof schema.availability.$inferInsert[] = [];
for (const providerId of [provider1Id, provider2Id]) {
  for (let day = 1; day <= 6; day++) { // Mon=1 to Sat=6
    availEntries.push({
      id: uuid(),
      providerId,
      dayOfWeek: day,
      startTime: "09:00",
      endTime: "12:00",
      isActive: true,
    });
    availEntries.push({
      id: uuid(),
      providerId,
      dayOfWeek: day,
      startTime: "13:00",
      endTime: "17:00",
      isActive: true,
    });
  }
}
db.insert(schema.availability).values(availEntries).run();

// Settings
db.insert(schema.settings).values([
  { key: "business_name", value: "Serenity Massage Studio", updatedAt: now },
  { key: "primary_color", value: "#6366f1", updatedAt: now },
  { key: "accent_color", value: "#8b5cf6", updatedAt: now },
  { key: "buffer_minutes", value: "15", updatedAt: now },
  { key: "slot_interval_minutes", value: "30", updatedAt: now },
  { key: "business_phone", value: "(555) 123-4567", updatedAt: now },
  { key: "business_email", value: "hello@serenitymassage.com", updatedAt: now },
  { key: "business_address", value: "123 Wellness Ave, Suite 100", updatedAt: now },
  { key: "timezone", value: "America/Los_Angeles", updatedAt: now },
  { key: "booking_lead_hours", value: "2", updatedAt: now },
]).run();

// Sample form template
db.insert(schema.formTemplates).values([
  {
    id: uuid(),
    name: "Health History Intake",
    description: "Standard health history form for new clients",
    fields: JSON.stringify([
      { type: "text", label: "Emergency Contact Name", required: true },
      { type: "text", label: "Emergency Contact Phone", required: true },
      { type: "textarea", label: "Current medications", required: false },
      { type: "textarea", label: "Known allergies", required: false },
      { type: "checkbox", label: "I have high blood pressure", required: false },
      { type: "checkbox", label: "I have diabetes", required: false },
      { type: "checkbox", label: "I am pregnant", required: false },
      { type: "textarea", label: "Areas of concern or pain", required: false },
      { type: "textarea", label: "Previous massage experience", required: false },
      { type: "radio", label: "Pressure preference", required: true, options: ["Light", "Medium", "Firm", "Deep"] },
    ]),
    isActive: true,
    createdAt: now,
    updatedAt: now,
  },
]).run();

console.log("✅ Database seeded successfully!");
console.log("   Admin: admin@studio.com / admin123");
console.log("   Provider: sarah@studio.com / provider123");
console.log("   Provider: mike@studio.com / provider123");

sqlite.close();
