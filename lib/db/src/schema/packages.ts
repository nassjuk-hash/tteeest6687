import { pgTable, text, serial, timestamp, numeric, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const packagesTable = pgTable("packages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sessions: integer("sessions").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  originalPrice: numeric("original_price", { precision: 10, scale: 2 }),
  sessionDuration: text("session_duration").notNull().default("45"),
  validityDays: integer("validity_days").notNull(),
  packageType: text("package_type").notNull().default("general"),
  tutorId: integer("tutor_id"),
  tutorName: text("tutor_name"),
  isActive: boolean("is_active").notNull().default(true),
  description: text("description"),
  features: jsonb("features").$type<{ text: string; included: boolean }[]>().notNull().default([]),
  permissions: jsonb("permissions").$type<string[]>().notNull().default([]),
  allowedCourseIds: jsonb("allowed_course_ids").$type<number[]>().notNull().default([]),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPackageSchema = createInsertSchema(packagesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPackage = z.infer<typeof insertPackageSchema>;
export type Package = typeof packagesTable.$inferSelect;
