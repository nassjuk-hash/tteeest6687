import { pgTable, text, serial, timestamp, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const bookingsTable = pgTable("bookings", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull(),
  tutorId: integer("tutor_id").notNull(),
  studentName: text("student_name").notNull(),
  tutorName: text("tutor_name").notNull(),
  subject: text("subject").notNull(),
  date: text("date").notNull(),
  duration: integer("duration").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  sessionType: text("session_type").notNull().default("online"),
  status: text("status").notNull().default("requested"),
  notes: text("notes"),
  recurrenceType: text("recurrence_type").notNull().default("none"),
  recurrenceCount: integer("recurrence_count").notNull().default(1),
  parentBookingId: integer("parent_booking_id"),
  location: text("location"),
  meetingLink: text("meeting_link"),
  cancellationReason: text("cancellation_reason"),
  refundAmount: numeric("refund_amount", { precision: 10, scale: 2 }),
  refundStatus: text("refund_status").notNull().default("none"),
  studentPackageId: integer("student_package_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertBookingSchema = createInsertSchema(bookingsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookingsTable.$inferSelect;
