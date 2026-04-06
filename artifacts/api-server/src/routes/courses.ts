import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { courseCategoriesTable, coursesTable, courseEnrollmentsTable } from "@workspace/db";
import { eq, desc, asc, and, sql } from "drizzle-orm";
import { z } from "zod";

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
    durationMinutes: d.durationMinutes,
    sortOrder: d.sortOrder,
    isActive: d.isActive,
    allowedPackages: d.allowedPackages,
    tags: d.tags,
    totalLessons: d.totalLessons,
  }).returning();
  res.status(201).json(mapCourse(course));
});

router.put("/courses/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const parsed = CourseBody.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const updateData: Record<string, unknown> = { ...parsed.data };
  const [course] = await db.update(coursesTable).set(updateData).where(eq(coursesTable.id, id)).returning();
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

export default router;
