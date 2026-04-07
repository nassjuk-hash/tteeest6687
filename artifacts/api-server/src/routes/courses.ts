import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { courseCategoriesTable, coursesTable, courseChaptersTable, courseLessonsTable, courseEnrollmentsTable } from "@workspace/db";
import { eq, desc, asc, and, sql } from "drizzle-orm";
import { z } from "zod";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, "../uploads");

const thumbnailStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `course_thumb_${Date.now()}${ext}`);
  },
});
const thumbnailUpload = multer({
  storage: thumbnailStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
    cb(null, allowed.includes(file.mimetype));
  },
});

const lessonFileStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safe = file.originalname.replace(/[^a-z0-9أ-ي._-]/gi, "_").slice(0, 40);
    cb(null, `lesson_file_${Date.now()}_${safe}`);
  },
});
const lessonFileUpload = multer({
  storage: lessonFileStorage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "image/jpeg", "image/jpg", "image/png", "image/webp",
      "video/mp4", "video/webm",
      "application/zip", "application/x-zip-compressed",
      "text/plain",
    ];
    cb(null, allowed.includes(file.mimetype));
  },
});

const router: IRouter = Router();

/* ─────────────────────────────────────────────
   COURSE CATEGORIES
───────────────────────────────────────────── */
const CategoryBody = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  icon: z.string().default("BookOpen"),
  color: z.string().default("#19A7CE"),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

router.get("/course-categories", async (_req, res): Promise<void> => {
  const cats = await db.select().from(courseCategoriesTable).orderBy(asc(courseCategoriesTable.sortOrder), asc(courseCategoriesTable.id));
  res.json(cats);
});

router.post("/course-categories", async (req, res): Promise<void> => {
  const parsed = CategoryBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [cat] = await db.insert(courseCategoriesTable).values({
    name: parsed.data.name,
    description: parsed.data.description ?? null,
    icon: parsed.data.icon,
    color: parsed.data.color,
    sortOrder: parsed.data.sortOrder,
    isActive: parsed.data.isActive,
  }).returning();
  res.status(201).json(cat);
});

router.put("/course-categories/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const parsed = CategoryBody.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [cat] = await db.update(courseCategoriesTable).set(parsed.data).where(eq(courseCategoriesTable.id, id)).returning();
  if (!cat) { res.status(404).json({ error: "Category not found" }); return; }
  res.json(cat);
});

router.delete("/course-categories/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [cat] = await db.delete(courseCategoriesTable).where(eq(courseCategoriesTable.id, id)).returning();
  if (!cat) { res.status(404).json({ error: "Category not found" }); return; }
  res.sendStatus(204);
});

/* ─────────────────────────────────────────────
   COURSES
───────────────────────────────────────────── */
const CourseBody = z.object({
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  categoryId: z.number().int().nullable().optional(),
  type: z.enum(["recorded", "interactive", "quiz"]).default("recorded"),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  thumbnailUrl: z.string().nullable().optional(),
  instructorName: z.string().nullable().optional(),
  price: z.number().min(0).default(0),
  durationMinutes: z.number().int().min(0).default(0),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
  allowedPackages: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  totalLessons: z.number().int().min(0).default(0),
});

function mapCourse(c: typeof coursesTable.$inferSelect) {
  return {
    id: c.id,
    title: c.title,
    description: c.description ?? null,
    categoryId: c.categoryId ?? null,
    type: c.type,
    status: c.status,
    thumbnailUrl: c.thumbnailUrl ?? null,
    instructorName: c.instructorName ?? null,
    price: parseFloat(String(c.price ?? "0")),
    durationMinutes: c.durationMinutes,
    sortOrder: c.sortOrder,
    isActive: c.isActive,
    allowedPackages: (c.allowedPackages as string[]) ?? [],
    tags: (c.tags as string[]) ?? [],
    totalLessons: c.totalLessons,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

/* ─── Upload course thumbnail ─── */
router.post("/courses/upload-thumbnail", thumbnailUpload.single("thumbnail"), async (req, res): Promise<void> => {
  if (!req.file) { res.status(400).json({ error: "لم يتم رفع أي ملف أو نوع الملف غير مدعوم" }); return; }
  const url = `/api/uploads/${req.file.filename}`;
  res.json({ url });
});

/* ─── Upload lesson attachment file ─── */
router.post("/courses/lessons/upload-file", lessonFileUpload.single("file"), async (req, res): Promise<void> => {
  if (!req.file) { res.status(400).json({ error: "لم يتم رفع أي ملف أو نوع الملف غير مدعوم (الحد الأقصى 50MB)" }); return; }
  const url = `/api/uploads/${req.file.filename}`;
  const originalName = req.file.originalname;
  res.json({ url, name: originalName, size: req.file.size });
});

router.get("/courses", async (req, res): Promise<void> => {
  const Query = z.object({
    categoryId: z.coerce.number().int().optional(),
    type: z.enum(["recorded", "interactive", "quiz"]).optional(),
    status: z.string().optional(),
  });
  const q = Query.safeParse(req.query);
  if (!q.success) { res.status(400).json({ error: q.error.message }); return; }

  let query = db.select().from(coursesTable).$dynamic();
  const conditions = [];
  if (q.data.categoryId) conditions.push(eq(coursesTable.categoryId, q.data.categoryId));
  if (q.data.type) conditions.push(eq(coursesTable.type, q.data.type));
  if (q.data.status) conditions.push(eq(coursesTable.status, q.data.status));
  if (conditions.length > 0) query = query.where(and(...conditions));

  const courses = await query.orderBy(asc(coursesTable.sortOrder), desc(coursesTable.createdAt));
  res.json(courses.map(mapCourse));
});

router.get("/courses/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, id));
  if (!course) { res.status(404).json({ error: "Course not found" }); return; }
  res.json(mapCourse(course));
});

router.post("/courses", async (req, res): Promise<void> => {
  const parsed = CourseBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const [course] = await db.insert(coursesTable).values({
    title: d.title,
    description: d.description ?? null,
    categoryId: d.categoryId ?? null,
    type: d.type,
    status: d.status,
    thumbnailUrl: d.thumbnailUrl ?? null,
    instructorName: d.instructorName ?? null,
    price: String(d.price ?? 0),
    durationMinutes: d.durationMinutes,
    sortOrder: d.sortOrder,
    isActive: d.isActive,
    allowedPackages: d.allowedPackages,
    tags: d.tags,
    totalLessons: d.totalLessons,
  } as any).returning();
  res.status(201).json(mapCourse(course));
});

router.put("/courses/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const parsed = CourseBody.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (updateData.price !== undefined) updateData.price = String(updateData.price);
  const [course] = await db.update(coursesTable).set(updateData as any).where(eq(coursesTable.id, id)).returning();
  if (!course) { res.status(404).json({ error: "Course not found" }); return; }
  res.json(mapCourse(course));
});

router.delete("/courses/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [course] = await db.delete(coursesTable).where(eq(coursesTable.id, id)).returning();
  if (!course) { res.status(404).json({ error: "Course not found" }); return; }
  res.sendStatus(204);
});

/* ─────────────────────────────────────────────
   COURSE ENROLLMENTS
───────────────────────────────────────────── */
router.get("/course-enrollments", async (req, res): Promise<void> => {
  const Query = z.object({
    studentId: z.coerce.number().int().optional(),
    courseId: z.coerce.number().int().optional(),
    status: z.string().optional(),
  });
  const q = Query.safeParse(req.query);
  if (!q.success) { res.status(400).json({ error: q.error.message }); return; }

  const conditions = [];
  if (q.data.studentId) conditions.push(eq(courseEnrollmentsTable.studentId, q.data.studentId));
  if (q.data.courseId) conditions.push(eq(courseEnrollmentsTable.courseId, q.data.courseId));
  if (q.data.status) conditions.push(eq(courseEnrollmentsTable.status, q.data.status));

  const enrollments = await db
    .select({
      enrollment: courseEnrollmentsTable,
      courseTitle: coursesTable.title,
      courseType: coursesTable.type,
    })
    .from(courseEnrollmentsTable)
    .leftJoin(coursesTable, eq(courseEnrollmentsTable.courseId, coursesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(courseEnrollmentsTable.enrolledAt));

  res.json(enrollments.map(r => ({
    ...r.enrollment,
    enrolledAt: r.enrollment.enrolledAt.toISOString(),
    completedAt: r.enrollment.completedAt?.toISOString() ?? null,
    expiresAt: r.enrollment.expiresAt?.toISOString() ?? null,
    courseTitle: r.courseTitle ?? null,
    courseType: r.courseType ?? null,
  })));
});

router.post("/course-enrollments", async (req, res): Promise<void> => {
  const Body = z.object({
    studentId: z.number().int(),
    courseId: z.number().int(),
    enrolledBy: z.string().default("admin"),
    expiresAt: z.string().nullable().optional(),
  });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const existing = await db.select().from(courseEnrollmentsTable)
    .where(and(
      eq(courseEnrollmentsTable.studentId, parsed.data.studentId),
      eq(courseEnrollmentsTable.courseId, parsed.data.courseId),
      eq(courseEnrollmentsTable.status, "active"),
    ));
  if (existing.length > 0) {
    res.status(409).json({ error: "المستخدم مسجل مسبقاً في هذا الكورس" });
    return;
  }

  const [enrollment] = await db.insert(courseEnrollmentsTable).values({
    studentId: parsed.data.studentId,
    courseId: parsed.data.courseId,
    enrolledBy: parsed.data.enrolledBy,
    status: "active",
    progress: 0,
    expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
  }).returning();

  res.status(201).json({
    ...enrollment,
    enrolledAt: enrollment.enrolledAt.toISOString(),
    completedAt: enrollment.completedAt?.toISOString() ?? null,
    expiresAt: enrollment.expiresAt?.toISOString() ?? null,
  });
});

router.put("/course-enrollments/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const Body = z.object({
    status: z.enum(["active", "completed", "dropped"]).optional(),
    progress: z.number().int().min(0).max(100).optional(),
  });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.status === "completed") updateData.completedAt = new Date();

  const [enrollment] = await db.update(courseEnrollmentsTable).set(updateData).where(eq(courseEnrollmentsTable.id, id)).returning();
  if (!enrollment) { res.status(404).json({ error: "Enrollment not found" }); return; }
  res.json({
    ...enrollment,
    enrolledAt: enrollment.enrolledAt.toISOString(),
    completedAt: enrollment.completedAt?.toISOString() ?? null,
    expiresAt: enrollment.expiresAt?.toISOString() ?? null,
  });
});

router.delete("/course-enrollments/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [e] = await db.delete(courseEnrollmentsTable).where(eq(courseEnrollmentsTable.id, id)).returning();
  if (!e) { res.status(404).json({ error: "Enrollment not found" }); return; }
  res.sendStatus(204);
});

/* ─────────────────────────────────────────────
   MEMBER MEMBERSHIPS (student-packages improved)
───────────────────────────────────────────── */
router.get("/member-memberships", async (req, res): Promise<void> => {
  const Query = z.object({ studentId: z.coerce.number().int().optional() });
  const q = Query.safeParse(req.query);
  if (!q.success) { res.status(400).json({ error: q.error.message }); return; }

  const { studentsTable, studentPackagesTable, packagesTable } = await import("@workspace/db");
  let query = db
    .select({
      sp: studentPackagesTable,
      studentName: studentsTable.name,
      studentEmail: studentsTable.email,
      packageName: packagesTable.name,
      permissions: packagesTable.permissions,
    })
    .from(studentPackagesTable)
    .leftJoin(studentsTable, eq(studentPackagesTable.studentId, studentsTable.id))
    .leftJoin(packagesTable, eq(studentPackagesTable.packageId, packagesTable.id))
    .$dynamic();

  if (q.data.studentId) {
    query = query.where(eq(studentPackagesTable.studentId, q.data.studentId));
  }

  const rows = await query.orderBy(desc(studentPackagesTable.purchasedAt));
  res.json(rows.map(r => ({
    id: r.sp.id,
    studentId: r.sp.studentId,
    studentName: r.studentName ?? null,
    studentEmail: r.studentEmail ?? null,
    packageId: r.sp.packageId,
    packageName: r.sp.packageName,
    permissions: (r.permissions as string[]) ?? [],
    remainingSessions: r.sp.remainingSessions,
    totalSessions: r.sp.totalSessions,
    purchasedAt: r.sp.purchasedAt.toISOString(),
    expiresAt: r.sp.expiresAt?.toISOString() ?? null,
    isActive: r.sp.isActive,
    receiptUrl: (r.sp as any).receiptUrl ?? null,
    receiptStatus: (r.sp as any).receiptStatus ?? "none",
    upgradeFromId: (r.sp as any).upgradeFromId ?? null,
    upgradePrice: (r.sp as any).upgradePrice ?? null,
  })));
});

router.post("/member-memberships", async (req, res): Promise<void> => {
  const { studentsTable, studentPackagesTable, packagesTable } = await import("@workspace/db");
  const Body = z.object({
    studentId: z.number().int(),
    packageId: z.number().int(),
    expiresAt: z.string().nullable().optional(),
  });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [pkg] = await db.select().from(packagesTable).where(eq(packagesTable.id, parsed.data.packageId));
  if (!pkg) { res.status(404).json({ error: "Package not found" }); return; }

  const expiresAt = parsed.data.expiresAt
    ? new Date(parsed.data.expiresAt)
    : new Date(Date.now() + pkg.validityDays * 86400000);

  const [sp] = await db.insert(studentPackagesTable).values({
    studentId: parsed.data.studentId,
    packageId: pkg.id,
    packageName: pkg.name,
    remainingSessions: pkg.sessions,
    totalSessions: pkg.sessions,
    expiresAt,
    isActive: true,
  }).returning();

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.studentId));
  res.status(201).json({
    id: sp.id,
    studentId: sp.studentId,
    studentName: student?.name ?? null,
    studentEmail: student?.email ?? null,
    packageId: sp.packageId,
    packageName: sp.packageName,
    permissions: (pkg.permissions as string[]) ?? [],
    remainingSessions: sp.remainingSessions,
    totalSessions: sp.totalSessions,
    purchasedAt: sp.purchasedAt.toISOString(),
    expiresAt: sp.expiresAt?.toISOString() ?? null,
    isActive: sp.isActive,
  });
});

router.delete("/member-memberships/:id", async (req, res): Promise<void> => {
  const { studentPackagesTable } = await import("@workspace/db");
  const id = parseInt(req.params.id, 10);
  const [sp] = await db.delete(studentPackagesTable).where(eq(studentPackagesTable.id, id)).returning();
  if (!sp) { res.status(404).json({ error: "Membership not found" }); return; }
  res.sendStatus(204);
});

router.patch("/member-memberships/:id", async (req, res): Promise<void> => {
  const { studentPackagesTable } = await import("@workspace/db");
  const id = parseInt(req.params.id, 10);
  const Body = z.object({
    expiresAt:         z.string().nullable().optional(),
    remainingSessions: z.number().int().min(0).optional(),
    totalSessions:     z.number().int().min(0).optional(),
    isActive:          z.boolean().optional(),
    adminNotes:        z.string().nullable().optional(),
    receiptStatus:     z.enum(["none", "pending_review", "approved", "rejected"]).optional(),
  });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { expiresAt, remainingSessions, totalSessions, isActive, adminNotes, receiptStatus } = parsed.data;
  const updates: Record<string, unknown> = {};
  if (expiresAt !== undefined)         updates.expiresAt         = expiresAt ? new Date(expiresAt) : null;
  if (remainingSessions !== undefined) updates.remainingSessions = remainingSessions;
  if (totalSessions !== undefined)     updates.totalSessions     = totalSessions;
  if (isActive !== undefined)          updates.isActive          = isActive;
  if (adminNotes !== undefined)        updates.adminNotes        = adminNotes;
  if (receiptStatus !== undefined) {
    updates.receiptStatus = receiptStatus;
    if (receiptStatus === "approved") updates.isActive = true;
  }

  if (Object.keys(updates).length === 0) { res.status(400).json({ error: "No fields to update" }); return; }

  const [sp] = await db.update(studentPackagesTable)
    .set(updates as any)
    .where(eq(studentPackagesTable.id, id))
    .returning();
  if (!sp) { res.status(404).json({ error: "Membership not found" }); return; }
  res.json({ success: true });
});

/* ─────────────────────────────────────────────
   COURSE CHAPTERS
───────────────────────────────────────────── */
const ChapterBody = z.object({
  courseId: z.number().int(),
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

function mapChapter(ch: typeof courseChaptersTable.$inferSelect) {
  return {
    id: ch.id,
    courseId: ch.courseId,
    title: ch.title,
    description: ch.description ?? null,
    sortOrder: ch.sortOrder,
    isActive: ch.isActive,
    createdAt: ch.createdAt.toISOString(),
  };
}

router.get("/course-chapters", async (req, res): Promise<void> => {
  const courseId = parseInt(String(req.query.courseId ?? ""), 10);
  if (isNaN(courseId)) { res.status(400).json({ error: "courseId required" }); return; }
  const chapters = await db
    .select()
    .from(courseChaptersTable)
    .where(eq(courseChaptersTable.courseId, courseId))
    .orderBy(asc(courseChaptersTable.sortOrder), asc(courseChaptersTable.id));
  res.json(chapters.map(mapChapter));
});

router.post("/course-chapters", async (req, res): Promise<void> => {
  const parsed = ChapterBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [ch] = await db.insert(courseChaptersTable).values({
    courseId: parsed.data.courseId,
    title: parsed.data.title,
    description: parsed.data.description ?? null,
    sortOrder: parsed.data.sortOrder,
    isActive: parsed.data.isActive,
  }).returning();
  res.status(201).json(mapChapter(ch));
});

router.put("/course-chapters/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const parsed = ChapterBody.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [ch] = await db.update(courseChaptersTable).set(parsed.data as any).where(eq(courseChaptersTable.id, id)).returning();
  if (!ch) { res.status(404).json({ error: "Chapter not found" }); return; }
  res.json(mapChapter(ch));
});

router.delete("/course-chapters/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  await db.delete(courseLessonsTable).where(eq(courseLessonsTable.chapterId, id));
  const [ch] = await db.delete(courseChaptersTable).where(eq(courseChaptersTable.id, id)).returning();
  if (!ch) { res.status(404).json({ error: "Chapter not found" }); return; }
  res.sendStatus(204);
});

/* ─────────────────────────────────────────────
   COURSE LESSONS
───────────────────────────────────────────── */
const LessonBody = z.object({
  chapterId: z.number().int(),
  courseId: z.number().int(),
  title: z.string().min(1),
  type: z.enum(["video", "quiz", "document", "text", "zoom"]).default("video"),
  videoUrl: z.string().nullable().optional(),
  videoType: z.enum(["link", "vimeo", "youtube", "upload", "zoom"]).default("link").optional(),
  fileUrl: z.string().nullable().optional(),
  quizData: z.object({
    questions: z.array(z.object({
      question: z.string(),
      options: z.array(z.string()),
      correctAnswer: z.number().int(),
      explanation: z.string().optional(),
    })),
  }).optional(),
  durationMinutes: z.number().int().min(0).default(0),
  sortOrder: z.number().int().default(0),
  isPreview: z.boolean().default(false),
  isLocked: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

function mapLesson(l: typeof courseLessonsTable.$inferSelect) {
  return {
    id: l.id,
    chapterId: l.chapterId,
    courseId: l.courseId,
    title: l.title,
    type: l.type,
    videoUrl: l.videoUrl ?? null,
    videoType: l.videoType ?? "link",
    fileUrl: l.fileUrl ?? null,
    quizData: (l.quizData as any) ?? { questions: [] },
    durationMinutes: l.durationMinutes,
    sortOrder: l.sortOrder,
    isPreview: l.isPreview,
    isLocked: (l as any).isLocked ?? false,
    isActive: l.isActive,
    createdAt: l.createdAt.toISOString(),
  };
}

router.get("/course-lessons", async (req, res): Promise<void> => {
  const chapterId = parseInt(String(req.query.chapterId ?? ""), 10);
  const courseId = parseInt(String(req.query.courseId ?? ""), 10);
  let query = db.select().from(courseLessonsTable).$dynamic();
  const conds = [];
  if (!isNaN(chapterId)) conds.push(eq(courseLessonsTable.chapterId, chapterId));
  if (!isNaN(courseId)) conds.push(eq(courseLessonsTable.courseId, courseId));
  if (conds.length > 0) query = query.where(and(...conds));
  const lessons = await query.orderBy(asc(courseLessonsTable.sortOrder), asc(courseLessonsTable.id));
  res.json(lessons.map(mapLesson));
});

router.post("/course-lessons", async (req, res): Promise<void> => {
  const parsed = LessonBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const [lesson] = await db.insert(courseLessonsTable).values({
    chapterId: d.chapterId,
    courseId: d.courseId,
    title: d.title,
    type: d.type,
    videoUrl: d.videoUrl ?? null,
    videoType: d.videoType ?? "link",
    fileUrl: d.fileUrl ?? null,
    quizData: d.quizData ?? { questions: [] },
    durationMinutes: d.durationMinutes,
    sortOrder: d.sortOrder,
    isPreview: d.isPreview,
    isActive: d.isActive,
    isLocked: d.isLocked ?? false,
  } as any).returning();
  res.status(201).json(mapLesson(lesson));
});

router.get("/course-lessons/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [lesson] = await db.select().from(courseLessonsTable).where(eq(courseLessonsTable.id, id));
  if (!lesson) { res.status(404).json({ error: "Lesson not found" }); return; }
  res.json(mapLesson(lesson));
});

router.put("/course-lessons/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const parsed = LessonBody.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [lesson] = await db.update(courseLessonsTable).set(parsed.data as any).where(eq(courseLessonsTable.id, id)).returning();
  if (!lesson) { res.status(404).json({ error: "Lesson not found" }); return; }
  res.json(mapLesson(lesson));
});

router.delete("/course-lessons/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [lesson] = await db.delete(courseLessonsTable).where(eq(courseLessonsTable.id, id)).returning();
  if (!lesson) { res.status(404).json({ error: "Lesson not found" }); return; }
  res.sendStatus(204);
});

/* ─────────────────────────────────────────────
   COURSE FULL CURRICULUM (chapters + lessons)
───────────────────────────────────────────── */
router.get("/courses/:id/curriculum", async (req, res): Promise<void> => {
  const courseId = parseInt(req.params.id, 10);
  const chapters = await db
    .select()
    .from(courseChaptersTable)
    .where(eq(courseChaptersTable.courseId, courseId))
    .orderBy(asc(courseChaptersTable.sortOrder), asc(courseChaptersTable.id));

  const lessons = await db
    .select()
    .from(courseLessonsTable)
    .where(eq(courseLessonsTable.courseId, courseId))
    .orderBy(asc(courseLessonsTable.sortOrder), asc(courseLessonsTable.id));

  const result = chapters.map(ch => ({
    ...mapChapter(ch),
    lessons: lessons.filter(l => l.chapterId === ch.id).map(mapLesson),
  }));
  res.json(result);
});

export default router;
