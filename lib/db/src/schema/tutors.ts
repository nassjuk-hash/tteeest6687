import { pgTable, text, serial, timestamp, numeric, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const tutorsTable = pgTable("tutors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  subject: text("subject").notNull(),
  bio: text("bio"),
  rating: numeric("rating", { precision: 3, scale: 2 }).notNull().default("0"),
  totalBookings: integer("total_bookings").notNull().default(0),
  status: text("status").notNull().default("pending"),
  hourlyRate: numeric("hourly_rate", { precision: 10, scale: 2 }).notNull(),
  sessionPrice: numeric("session_price", { precision: 10, scale: 2 }),
  commissionRate: numeric("commission_rate", { precision: 5, scale: 2 }).notNull().default("20"),
  avatarUrl: text("avatar_url"),
  qualifications: text("qualifications"),
  experience: integer("experience"),
  availableOnline: boolean("available_online").notNull().default(true),
  availableInPerson: boolean("available_in_person").notNull().default(false),
  passwordHash: text("password_hash"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertTutorSchema = createInsertSchema(tutorsTable).omit({ id: true, createdAt: true, updatedAt: true, totalBookings: true, rating: true });
export type InsertTutor = z.infer<typeof insertTutorSchema>;
export type Tutor = typeof tutorsTable.$inferSelect;
