import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const studentPackagesTable = pgTable("student_packages", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull(),
  packageId: integer("package_id").notNull(),
  packageName: text("package_name").notNull(),
  remainingSessions: integer("remaining_sessions").notNull(),
  totalSessions: integer("total_sessions").notNull(),
  purchasedAt: timestamp("purchased_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  receiptUrl: text("receipt_url"),
  receiptStatus: text("receipt_status").notNull().default("none"),
  adminNotes: text("admin_notes"),
});

export const insertStudentPackageSchema = createInsertSchema(studentPackagesTable).omit({ id: true, createdAt: true });
export type InsertStudentPackage = z.infer<typeof insertStudentPackageSchema>;
export type StudentPackage = typeof studentPackagesTable.$inferSelect;
