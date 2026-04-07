import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";

export const researchLibraryTable = pgTable("research_library", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  fileUrl: text("file_url"),
  fileName: text("file_name"),
  fileSize: integer("file_size"),
  fileType: text("file_type"),
  category: text("category").notNull().default("عام"),
  requiredMembership: text("required_membership").notNull().default("member"),
  author: text("author"),
  tags: text("tags").notNull().default("[]"),
  isActive: boolean("is_active").notNull().default(true),
  downloadCount: integer("download_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
