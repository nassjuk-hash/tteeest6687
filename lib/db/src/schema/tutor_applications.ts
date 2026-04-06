import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const tutorApplicationsTable = pgTable("tutor_applications", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  password: text("password"),
  cvUrl: text("cv_url"),
  description: text("description").notNull(),
  subject: text("subject"),
  teachingGrades: text("teaching_grades"),
  status: text("status").notNull().default("pending"),
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const tutorApplicationMessagesTable = pgTable("tutor_application_messages", {
  id: serial("id").primaryKey(),
  applicationId: serial("application_id").notNull(),
  senderRole: text("sender_role").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTutorApplicationSchema = createInsertSchema(tutorApplicationsTable).omit({ id: true, createdAt: true, updatedAt: true, status: true, adminNotes: true });
export type InsertTutorApplication = z.infer<typeof insertTutorApplicationSchema>;
export type TutorApplication = typeof tutorApplicationsTable.$inferSelect;
export type TutorApplicationMessage = typeof tutorApplicationMessagesTable.$inferSelect;
