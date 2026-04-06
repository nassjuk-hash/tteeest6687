import { pgTable, text, serial, timestamp, integer, boolean, jsonb, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const courseCategoriesTable = pgTable("course_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  icon: text("icon").notNull().default("BookOpen"),
  color: text("color").notNull().default("#19A7CE"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const coursesTable = pgTable("courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  categoryId: integer("category_id"),
  type: text("type").notNull().default("recorded"),
  status: text("status").notNull().default("draft"),
  thumbnailUrl: text("thumbnail_url"),
  instructorName: text("instructor_name"),
  price: numeric("price", { precision: 10, scale: 2 }).notNull().default("0"),
  durationMinutes: integer("duration_minutes").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  allowedPackages: jsonb("allowed_packages").$type<string[]>().notNull().default([]),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  totalLessons: integer("total_lessons").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const courseChaptersTable = pgTable("course_chapters", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const courseLessonsTable = pgTable("course_lessons", {
  id: serial("id").primaryKey(),
  chapterId: integer("chapter_id").notNull(),
  courseId: integer("course_id").notNull(),
  title: text("title").notNull(),
  type: text("type").notNull().default("video"),
  videoUrl: text("video_url"),
  videoType: text("video_type").default("link"),
  fileUrl: text("file_url"),
  quizData: jsonb("quiz_data").$type<{
    questions: Array<{
      question: string;
      options: string[];
      correctAnswer: number;
      explanation?: string;
    }>;
  }>().default({ questions: [] }),
  durationMinutes: integer("duration_minutes").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
  isPreview: boolean("is_preview").notNull().default(false),
  isLocked: boolean("is_locked").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const courseEnrollmentsTable = pgTable("course_enrollments", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull(),
  courseId: integer("course_id").notNull(),
  enrolledBy: text("enrolled_by").notNull().default("admin"),
  status: text("status").notNull().default("active"),
  progress: integer("progress").notNull().default(0),
  enrolledAt: timestamp("enrolled_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
});

export const insertCourseCategorySchema = createInsertSchema(courseCategoriesTable).omit({ id: true, createdAt: true });
export const insertCourseSchema = createInsertSchema(coursesTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCourseChapterSchema = createInsertSchema(courseChaptersTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCourseLessonSchema = createInsertSchema(courseLessonsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCourseEnrollmentSchema = createInsertSchema(courseEnrollmentsTable).omit({ id: true, enrolledAt: true });

export type CourseCategory = typeof courseCategoriesTable.$inferSelect;
export type Course = typeof coursesTable.$inferSelect;
export type CourseChapter = typeof courseChaptersTable.$inferSelect;
export type CourseLesson = typeof courseLessonsTable.$inferSelect;
export type CourseEnrollment = typeof courseEnrollmentsTable.$inferSelect;
export type InsertCourseCategory = z.infer<typeof insertCourseCategorySchema>;
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type InsertCourseChapter = z.infer<typeof insertCourseChapterSchema>;
export type InsertCourseLesson = z.infer<typeof insertCourseLessonSchema>;
export type InsertCourseEnrollment = z.infer<typeof insertCourseEnrollmentSchema>;
