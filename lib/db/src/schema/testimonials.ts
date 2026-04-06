import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";

export const testimonialsTable = pgTable("testimonials", {
  id: serial("id").primaryKey(),
  type: text("type").notNull().default("text"),
  reviewerName: text("reviewer_name").notNull(),
  reviewerTitle: text("reviewer_title"),
  content: text("content").notNull(),
  mediaUrl: text("media_url"),
  rating: integer("rating").notNull().default(5),
  isVisible: boolean("is_visible").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Testimonial = typeof testimonialsTable.$inferSelect;
