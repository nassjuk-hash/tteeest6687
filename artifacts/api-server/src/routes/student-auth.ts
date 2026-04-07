import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db, studentsTable, bookingsTable, reviewsTable, conversationsTable, messagesTable, tutorsTable, supportTicketsTable, studentPackagesTable, packagesTable, courseEnrollmentsTable, coursesTable, courseLessonsTable } from "@workspace/db";
import { eq, sql, desc, asc, and, inArray } from "drizzle-orm";
import { createHash } from "crypto";
import { z } from "zod";
import { verifyStudentToken } from "../lib/jwt.js";

const router: IRouter = Router();

function hashPassword(password: string): string {
  return createHash("sha256").update(password + "tutoring_salt_2024").digest("hex");
}

function generateToken(studentId: number): string {
  const payload = `${studentId}:${Date.now()}:tutoring_secret`;
  return Buffer.from(payload).toString("base64");
}

function verifyToken(token: string): number | null {
  try {
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const parts = decoded.split(":");
    if (parts.length < 3) return null;
    const studentId = parseInt(parts[0], 10);
    if (isNaN(studentId)) return null;
    return studentId;
  } catch {
    return null;
  }
}

function mapStudent(s: typeof studentsTable.$inferSelect) {
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    phone: s.phone ?? null,
    totalBookings: s.totalBookings,
    totalPaid: parseFloat(String(s.totalPaid)),
    status: s.status as "active" | "banned",
    avatarUrl: s.avatarUrl ?? null,
    createdAt: s.createdAt.toISOString(),
  };
}

function mapBooking(b: typeof bookingsTable.$inferSelect) {
  return {
    id: b.id,
    studentId: b.studentId,
    tutorId: b.tutorId,
    studentName: b.studentName,
    tutorName: b.tutorName,
    subject: b.subject,
    date: b.date,
    duration: b.duration,
    price: parseFloat(String(b.price)),
    sessionType: b.sessionType,
    status: b.status,
    notes: b.notes ?? null,
    recurrenceType: b.recurrenceType,
    recurrenceCount: b.recurrenceCount,
    parentBookingId: b.parentBookingId ?? null,
    cancellationReason: b.cancellationReason ?? null,
    refundAmount: b.refundAmount ? parseFloat(String(b.refundAmount)) : null,
    refundStatus: b.refundStatus,
    studentPackageId: b.studentPackageId ?? null,
    meetingLink: b.meetingLink ?? null,
    location: b.location ?? null,
    createdAt: b.createdAt.toISOString(),
  };
}

async function requireStudent(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = req.headers.authorization;
  if (!token) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const bearerToken = token.startsWith("Bearer ") ? token.slice(7) : token;

  let studentId: number | null = verifyToken(bearerToken);

  if (!studentId) {
    try {
      const jwtPayload = verifyStudentToken(bearerToken);
      if (jwtPayload?.studentId) studentId = jwtPayload.studentId;
    } catch {
      /* not a JWT token */
    }
  }

  if (!studentId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));
  if (!student) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  (req as Request & { student: typeof studentsTable.$inferSelect }).student = student;
  next();
}

const RegisterBody = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional().nullable(),
  password: z.string().min(6),
});

const LoginBody = z.object({
  email: z.string().min(1),
  password: z.string(),
});

router.post("/auth/student/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await db.select().from(studentsTable).where(eq(studentsTable.email, parsed.data.email));
  if (existing.length > 0) {
    res.status(409).json({ error: "Email already in use" });
    return;
  }

  if (parsed.data.phone) {
    const existingPhone = await db.select().from(studentsTable).where(eq(studentsTable.phone, parsed.data.phone));
    if (existingPhone.length > 0) {
      res.status(409).json({ error: "Phone already in use" });
      return;
    }
  }

  const [student] = await db.insert(studentsTable).values({
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone ?? null,
    passwordHash: hashPassword(parsed.data.password),
    status: "active",
  }).returning();

  const token = generateToken(student.id);
  res.status(201).json({ student: mapStudent(student), token });
});

router.post("/auth/student/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const identifier = parsed.data.email.trim();
  const isPhone = /^[\d\+\s\-\(\)]+$/.test(identifier) && identifier.replace(/\D/g, "").length >= 7;

  let student: typeof studentsTable.$inferSelect | undefined;
  if (isPhone) {
    const normalized = identifier.replace(/\D/g, "");
    const results = await db.select().from(studentsTable);
    student = results.find(s => s.phone && s.phone.replace(/\D/g, "") === normalized);
  } else {
    const [found] = await db.select().from(studentsTable).where(eq(studentsTable.email, identifier));
    student = found;
  }

  if (!student) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  if (student.passwordHash === null) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const expectedHash = hashPassword(parsed.data.password);
  if (student.passwordHash !== expectedHash) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = generateToken(student.id);
  res.json({ student: mapStudent(student), token });
});

router.get("/auth/student/me", requireStudent, async (req, res): Promise<void> => {
  const student = (req as Request & { student: typeof studentsTable.$inferSelect }).student;
  res.json(mapStudent(student));
});

router.patch("/auth/student/me", requireStudent, async (req, res): Promise<void> => {
  const student = (req as Request & { student: typeof studentsTable.$inferSelect }).student;
  const UpdateBody = z.object({
    name: z.string().optional(),
    phone: z.string().nullable().optional(),
    avatarUrl: z.string().nullable().optional(),
  });

  const parsed = UpdateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db.update(studentsTable)
    .set(parsed.data)
    .where(eq(studentsTable.id, student.id))
    .returning();

  res.json(mapStudent(updated));
});

router.get("/auth/student/bookings", requireStudent, async (req, res): Promise<void> => {
  const student = (req as Request & { student: typeof studentsTable.$inferSelect }).student;
  const statusFilter = req.query.status as string;

  let whereClause;
  if (statusFilter && statusFilter !== "all" && statusFilter !== "upcoming") {
    whereClause = and(eq(bookingsTable.studentId, student.id), eq(bookingsTable.status, statusFilter));
  } else if (statusFilter === "upcoming") {
    whereClause = and(eq(bookingsTable.studentId, student.id), eq(bookingsTable.status, "confirmed"));
  } else {
    whereClause = eq(bookingsTable.studentId, student.id);
  }

  const bookings = await db.select()
    .from(bookingsTable)
    .where(whereClause)
    .orderBy(desc(bookingsTable.createdAt));

  res.json(bookings.map(mapBooking));
});

router.patch("/auth/student/bookings/:id/note", requireStudent, async (req, res): Promise<void> => {
  const student = (req as Request & { student: typeof studentsTable.$inferSelect }).student;
  const id = parseInt(req.params.id, 10);

  const parsed = z.object({ notes: z.string() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [booking] = await db.update(bookingsTable)
    .set({ notes: parsed.data.notes })
    .where(and(eq(bookingsTable.id, id), eq(bookingsTable.studentId, student.id)))
    .returning();

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.json(mapBooking(booking));
});

router.get("/auth/student/conversations", requireStudent, async (req, res): Promise<void> => {
  const student = (req as Request & { student: typeof studentsTable.$inferSelect }).student;
  const conversations = await db.select({
    id: conversationsTable.id,
    studentId: conversationsTable.studentId,
    tutorId: conversationsTable.tutorId,
    studentName: conversationsTable.studentName,
    tutorName: conversationsTable.tutorName,
    lastMessage: conversationsTable.lastMessage,
    studentUnreadCount: conversationsTable.studentUnreadCount,
    createdAt: conversationsTable.createdAt,
    tutorAvatarUrl: tutorsTable.avatarUrl,
  })
    .from(conversationsTable)
    .leftJoin(tutorsTable, eq(conversationsTable.tutorId, tutorsTable.id))
    .where(eq(conversationsTable.studentId, student.id))
    .orderBy(desc(conversationsTable.lastMessageAt));

  res.json(conversations.map(c => ({
    id: c.id,
    studentId: c.studentId,
    tutorId: c.tutorId,
    studentName: c.studentName,
    tutorName: c.tutorName,
    lastMessage: c.lastMessage ?? null,
    unreadCount: c.studentUnreadCount ?? 0,
    updatedAt: c.createdAt.toISOString(),
    tutorAvatarUrl: c.tutorAvatarUrl ?? null,
  })));
});

router.get("/auth/student/conversations/:id/messages", requireStudent, async (req, res): Promise<void> => {
  const student = (req as Request & { student: typeof studentsTable.$inferSelect }).student;
  const id = parseInt(req.params.id, 10);

  const [conv] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.id, id), eq(conversationsTable.studentId, student.id)));

  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  /* Mark as read by student — reset student's unread count */
  await db.update(conversationsTable)
    .set({ studentUnreadCount: 0 })
    .where(eq(conversationsTable.id, id));

  const msgs = await db.select().from(messagesTable)
    .where(eq(messagesTable.conversationId, id))
    .orderBy(asc(messagesTable.sentAt));

  res.json(msgs.map(m => ({
    id: m.id,
    conversationId: m.conversationId,
    senderId: m.senderId,
    senderType: m.senderType,
    content: m.content,
    sentAt: m.sentAt.toISOString(),
    isRead: m.isRead === 1,
  })));
});

router.post("/auth/student/conversations/:id/messages", requireStudent, async (req, res): Promise<void> => {
  const student = (req as Request & { student: typeof studentsTable.$inferSelect }).student;
  const id = parseInt(req.params.id, 10);

  const parsed = z.object({ content: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [conv] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.id, id), eq(conversationsTable.studentId, student.id)));

  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const [msg] = await db.insert(messagesTable).values({
    conversationId: id,
    senderId: student.id,
    senderType: "student",
    content: parsed.data.content,
    isRead: 0,
  }).returning();

  await db.update(conversationsTable).set({
    lastMessage: parsed.data.content,
    lastMessageAt: new Date(),
    unreadCount: sql`${conversationsTable.unreadCount} + 1`,
    tutorUnreadCount: sql`${conversationsTable.tutorUnreadCount} + 1`,
  }).where(eq(conversationsTable.id, id));

  res.status(201).json({
    id: msg.id,
    conversationId: msg.conversationId,
    senderId: msg.senderId,
    senderType: msg.senderType,
    content: msg.content,
    sentAt: msg.sentAt.toISOString(),
    isRead: false,
  });
});

router.get("/auth/student/reviews", requireStudent, async (req, res): Promise<void> => {
  const student = (req as Request & { student: typeof studentsTable.$inferSelect }).student;

  const completedBookings = await db.select()
    .from(bookingsTable)
    .where(and(eq(bookingsTable.studentId, student.id), eq(bookingsTable.status, "completed")));

  const submittedReviews = await db.select()
    .from(reviewsTable)
    .where(eq(reviewsTable.studentId, student.id));

  const submittedBookingIds = new Set(submittedReviews.map(r => r.bookingId).filter(Boolean));
  const pendingReviews = completedBookings.filter(b => !submittedBookingIds.has(b.id));

  res.json({
    pendingReviews: pendingReviews.map(mapBooking),
    submittedReviews: submittedReviews.map(r => ({
      id: r.id,
      tutorId: r.tutorId,
      studentId: r.studentId,
      tutorName: r.tutorName,
      studentName: r.studentName,
      rating: r.rating,
      comment: r.comment ?? null,
      isVisible: r.isVisible,
      createdAt: r.createdAt.toISOString(),
    })),
  });
});

router.post("/auth/student/reviews", requireStudent, async (req, res): Promise<void> => {
  const student = (req as Request & { student: typeof studentsTable.$inferSelect }).student;

  const parsed = z.object({
    tutorId: z.number(),
    rating: z.number().min(1).max(5),
    comment: z.string().optional(),
    bookingId: z.number().optional(),
  }).safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { tutorsTable } = await import("@workspace/db");
  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, parsed.data.tutorId));

  const [review] = await db.insert(reviewsTable).values({
    tutorId: parsed.data.tutorId,
    studentId: student.id,
    tutorName: tutor?.name ?? "مدرس",
    studentName: student.name,
    rating: parsed.data.rating,
    comment: parsed.data.comment ?? "",
    bookingId: parsed.data.bookingId ?? null,
    isVisible: true,
  }).returning();

  res.status(201).json({
    id: review.id,
    tutorId: review.tutorId,
    studentId: review.studentId,
    tutorName: review.tutorName,
    studentName: review.studentName,
    rating: review.rating,
    comment: review.comment ?? null,
    isVisible: review.isVisible,
    createdAt: review.createdAt.toISOString(),
  });
});

router.post("/auth/student/checkout", requireStudent, async (req, res): Promise<void> => {
  const student = (req as Request & { student: typeof studentsTable.$inferSelect }).student;

  const parsed = z.object({
    tutorId: z.number(),
    date: z.string(),
    duration: z.number().default(60),
    sessionType: z.enum(["online", "in_person"]).default("online"),
    location: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
    paymentMethod: z.enum(["card", "wamid"]).default("card"),
    cardNumber: z.string().optional(),
    cardHolder: z.string().optional(),
    expiryDate: z.string().optional(),
    cvv: z.string().optional(),
  }).safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { paymentMethod } = parsed.data;

  if (paymentMethod === "card") {
    if (!parsed.data.cardNumber || !parsed.data.cardHolder || !parsed.data.expiryDate || !parsed.data.cvv) {
      res.status(400).json({ error: "بيانات البطاقة غير مكتملة" });
      return;
    }
  }

  const { tutorsTable, paymentsTable } = await import("@workspace/db");
  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, parsed.data.tutorId));
  if (!tutor) {
    res.status(404).json({ error: "Tutor not found" });
    return;
  }

  const price = tutor.sessionPrice ? parseFloat(String(tutor.sessionPrice)) : parseFloat(String(tutor.hourlyRate));
  const bookingStatus = paymentMethod === "wamid" ? "pending" : "confirmed";

  const [booking] = await db.insert(bookingsTable).values({
    studentId: student.id,
    tutorId: tutor.id,
    studentName: student.name,
    tutorName: tutor.name,
    subject: tutor.subject,
    date: parsed.data.date,
    duration: parsed.data.duration,
    price: String(price),
    sessionType: parsed.data.sessionType,
    location: parsed.data.location ?? null,
    status: bookingStatus,
    notes: parsed.data.notes ?? null,
    recurrenceType: "none",
    recurrenceCount: 1,
    refundStatus: "none",
  }).returning();

  const cardLastFour = paymentMethod === "card" && parsed.data.cardNumber
    ? parsed.data.cardNumber.replace(/\s/g, "").slice(-4)
    : null;

  const [payment] = await db.insert(paymentsTable).values({
    bookingId: booking.id,
    amount: String(price),
    cardLastFour,
    paymentMethod,
    status: paymentMethod === "wamid" ? "pending" : "completed",
    receiptStatus: "none",
  } as any).returning();

  await db.update(studentsTable)
    .set({ totalBookings: sql`${studentsTable.totalBookings} + 1` })
    .where(eq(studentsTable.id, student.id));

  await db.update(tutorsTable)
    .set({ totalBookings: sql`${tutorsTable.totalBookings} + 1` })
    .where(eq(tutorsTable.id, tutor.id));

  const { transactionsTable } = await import("@workspace/db");
  await db.insert(transactionsTable).values({
    type: "payment",
    amount: String(price),
    description: `حجز جلسة (${paymentMethod === "wamid" ? "تحويل ومض" : "بطاقة"}) - ${student.name} مع ${tutor.name} (${tutor.subject})`,
    relatedEntityId: booking.id,
    relatedEntityType: "booking",
  });

  res.status(201).json({
    bookings: [mapBooking(booking)],
    paymentId: payment.id,
    paymentMethod,
    message: paymentMethod === "wamid"
      ? "تم تسجيل الحجز. يرجى تحويل المبلغ ورفع الإيصال لتأكيد الحجز."
      : "تم الحجز بنجاح",
  });
});

/* ── Upload Wamid Receipt ── */
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dirname2 = path.dirname(fileURLToPath(import.meta.url));
const uploadDir2 = path.join(__dirname2, "../uploads");
if (!fs.existsSync(uploadDir2)) fs.mkdirSync(uploadDir2, { recursive: true });

const wamidStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir2),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `wamid_receipt_${Date.now()}${ext}`);
  },
});
const wamidUpload = multer({
  storage: wamidStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/jpg", "application/pdf"];
    cb(null, allowed.includes(file.mimetype));
  },
});

router.post(
  "/auth/student/wamid-receipt/:paymentId",
  requireStudent,
  wamidUpload.single("receipt"),
  async (req, res): Promise<void> => {
    const student = (req as any).student as typeof studentsTable.$inferSelect;
    const paymentId = parseInt(req.params.paymentId);
    if (isNaN(paymentId)) { res.status(400).json({ error: "معرف غير صحيح" }); return; }
    if (!req.file) { res.status(400).json({ error: "يرجى رفع الإيصال" }); return; }

    const { paymentsTable } = await import("@workspace/db");

    const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, paymentId));
    if (!payment) { res.status(404).json({ error: "الدفعة غير موجودة" }); return; }

    const [booking] = await db.select().from(bookingsTable).where(
      and(eq(bookingsTable.id, payment.bookingId), eq(bookingsTable.studentId, student.id))
    );
    if (!booking) { res.status(403).json({ error: "غير مصرح" }); return; }

    const receiptUrl = `/api/uploads/${req.file.filename}`;
    await db.update(paymentsTable)
      .set({ receiptUrl, receiptStatus: "pending_review" } as any)
      .where(eq(paymentsTable.id, paymentId));

    res.json({ receiptUrl, message: "تم رفع الإيصال بنجاح، سيتم مراجعته قريباً" });
  }
);

/* ── Upload Membership Receipt ── */

router.post(
  "/auth/student/membership-receipt/:membershipId",
  requireStudent,
  wamidUpload.single("receipt"),
  async (req, res): Promise<void> => {
    const student = (req as any).student as typeof studentsTable.$inferSelect;
    const membershipId = parseInt(req.params.membershipId);
    if (isNaN(membershipId)) { res.status(400).json({ error: "معرف غير صحيح" }); return; }
    if (!req.file) { res.status(400).json({ error: "يرجى رفع الإيصال" }); return; }

    const { studentPackagesTable } = await import("@workspace/db");

    const [membership] = await db.select().from(studentPackagesTable)
      .where(and(eq(studentPackagesTable.id, membershipId), eq(studentPackagesTable.studentId, student.id)));
    if (!membership) { res.status(404).json({ error: "الاشتراك غير موجود" }); return; }

    const receiptUrl = `/api/uploads/${req.file.filename}`;
    await db.update(studentPackagesTable)
      .set({ receiptUrl, receiptStatus: "pending_review" } as any)
      .where(eq(studentPackagesTable.id, membershipId));

    res.json({ receiptUrl, message: "تم رفع الإيصال بنجاح، سيتم مراجعته قريباً" });
  }
);

/* ── Student Support Tickets ── */

router.get("/auth/student/support-tickets", requireStudent, async (req, res): Promise<void> => {
  const student = (req as any).student as typeof studentsTable.$inferSelect;
  try {
    const tickets = await db
      .select()
      .from(supportTicketsTable)
      .where(eq(supportTicketsTable.email, student.email))
      .orderBy(desc(supportTicketsTable.createdAt));
    res.json({ tickets });
  } catch (err) {
    console.error("Get student tickets error:", err);
    res.status(500).json({ error: "فشل جلب التذاكر" });
  }
});

const StudentTicketSchema = z.object({
  subject: z.string().min(3),
  description: z.string().min(10),
});

router.post("/auth/student/support-tickets", requireStudent, async (req, res): Promise<void> => {
  const student = (req as any).student as typeof studentsTable.$inferSelect;
  const parsed = StudentTicketSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات التذكرة غير مكتملة" });
    return;
  }
  try {
    const [ticket] = await db.insert(supportTicketsTable).values({
      name: student.name,
      email: student.email,
      phone: student.phone ?? undefined,
      subject: parsed.data.subject,
      description: parsed.data.description,
      status: "open",
      priority: "normal",
    }).returning();
    res.status(201).json({ ticket, message: "تم إرسال التذكرة بنجاح" });
  } catch (err) {
    console.error("Create student ticket error:", err);
    res.status(500).json({ error: "فشل إنشاء التذكرة" });
  }
});

/* ─────────────────────────────────────────────
   HELPER: CHECK STUDENT COURSE ACCESS
   Returns { allowed: boolean, reason: string }
   - allowed=true if student has active package that grants course access
   - "all_courses" permission grants access to all courses
   - allowedCourseIds lists specific courses
───────────────────────────────────────────── */
async function checkStudentCourseAccess(studentId: number, courseId: number): Promise<{ allowed: boolean; reason: string }> {
  const activePackages = await db
    .select()
    .from(studentPackagesTable)
    .where(and(eq(studentPackagesTable.studentId, studentId), eq(studentPackagesTable.isActive, true)));

  if (activePackages.length === 0) {
    return { allowed: false, reason: "no_active_package" };
  }

  for (const sp of activePackages) {
    const [pkg] = await db.select().from(packagesTable).where(eq(packagesTable.id, sp.packageId)).limit(1);
    if (!pkg) continue;

    const permissions = (pkg.permissions as string[]) ?? [];
    const allowedCourseIds = (pkg.allowedCourseIds as number[]) ?? [];

    if (permissions.includes("all_courses")) {
      return { allowed: true, reason: "all_courses_permission" };
    }
    if (allowedCourseIds.includes(courseId)) {
      return { allowed: true, reason: "specific_course_access" };
    }
    if (allowedCourseIds.length === 0 && permissions.length > 0) {
      return { allowed: true, reason: "general_package_access" };
    }
  }

  return { allowed: false, reason: "course_not_in_package" };
}

/* ─────────────────────────────────────────────
   MEMBER DASHBOARD: MY PACKAGES / MEMBERSHIP
───────────────────────────────────────────── */
router.get("/auth/student/my-packages", requireStudent, async (req, res): Promise<void> => {
  const student = (req as any).student as typeof studentsTable.$inferSelect;
  try {
    const packages = await db
      .select()
      .from(studentPackagesTable)
      .where(eq(studentPackagesTable.studentId, student.id))
      .orderBy(desc(studentPackagesTable.purchasedAt));

    const result = await Promise.all(
      packages.map(async (sp) => {
        const [pkg] = await db
          .select()
          .from(packagesTable)
          .where(eq(packagesTable.id, sp.packageId))
          .limit(1);
        return {
          id: sp.id,
          packageId: sp.packageId,
          packageName: sp.packageName,
          remainingSessions: sp.remainingSessions,
          totalSessions: sp.totalSessions,
          purchasedAt: sp.purchasedAt.toISOString(),
          expiresAt: sp.expiresAt?.toISOString() ?? null,
          isActive: sp.isActive,
          packageDetails: pkg ? {
            name: pkg.name,
            price: parseFloat(String(pkg.price)),
            originalPrice: pkg.originalPrice ? parseFloat(String(pkg.originalPrice)) : null,
            validityDays: pkg.validityDays,
            sessions: pkg.sessions,
            features: (pkg.features as { text: string; included: boolean }[]) ?? [],
            permissions: (pkg.permissions as string[]) ?? [],
            description: pkg.description ?? null,
          } : null,
        };
      })
    );
    res.json(result);
  } catch (err) {
    console.error("my-packages error:", err);
    res.status(500).json({ error: "فشل جلب بيانات الاشتراك" });
  }
});

/* ─────────────────────────────────────────────
   PURCHASE PACKAGE
───────────────────────────────────────────── */
router.post("/auth/student/purchase-package", requireStudent, async (req, res): Promise<void> => {
  const student = (req as any).student as typeof studentsTable.$inferSelect;
  const { packageId } = req.body;
  if (!packageId || isNaN(parseInt(packageId))) {
    res.status(400).json({ error: "معرف الباقة غير صحيح" });
    return;
  }
  try {
    const [pkg] = await db.select().from(packagesTable).where(eq(packagesTable.id, parseInt(packageId))).limit(1);
    if (!pkg) { res.status(404).json({ error: "الباقة غير موجودة" }); return; }

    const expiresAt = pkg.validityDays > 0
      ? new Date(Date.now() + pkg.validityDays * 24 * 60 * 60 * 1000)
      : null;

    const [sp] = await db.insert(studentPackagesTable).values({
      studentId: student.id,
      packageId: pkg.id,
      packageName: pkg.name,
      remainingSessions: pkg.sessions,
      totalSessions: pkg.sessions,
      purchasedAt: new Date(),
      expiresAt,
      isActive: false,
    }).returning();

    res.json({
      success: true,
      subscriptionId: sp.id,
      packageName: pkg.name,
      price: parseFloat(String(pkg.price)),
      sessions: pkg.sessions,
      validityDays: pkg.validityDays,
      message: "تم استلام طلب الاشتراك. سيتم تفعيل العضوية بعد التحقق من الدفع.",
    });
  } catch (err) {
    console.error("purchase-package error:", err);
    res.status(500).json({ error: "فشل إتمام الاشتراك" });
  }
});

/* ─────────────────────────────────────────────
   REQUEST UPGRADE
───────────────────────────────────────────── */
router.post("/auth/student/request-upgrade", requireStudent, async (req, res): Promise<void> => {
  const student = (req as any).student as typeof studentsTable.$inferSelect;
  const { newPackageId } = req.body;
  if (!newPackageId || isNaN(parseInt(newPackageId))) {
    res.status(400).json({ error: "معرف الباقة الجديدة غير صحيح" }); return;
  }
  try {
    // Find current active subscription
    const [current] = await db
      .select()
      .from(studentPackagesTable)
      .where(and(eq(studentPackagesTable.studentId, student.id), eq(studentPackagesTable.isActive, true)))
      .orderBy(desc(studentPackagesTable.purchasedAt))
      .limit(1);
    if (!current) { res.status(400).json({ error: "لا يوجد اشتراك نشط للترقية منه" }); return; }

    // Fetch old and new package details
    const [newPkg] = await db.select().from(packagesTable).where(eq(packagesTable.id, parseInt(newPackageId))).limit(1);
    if (!newPkg) { res.status(404).json({ error: "الباقة الجديدة غير موجودة" }); return; }

    const [oldPkg] = await db.select().from(packagesTable).where(eq(packagesTable.id, current.packageId)).limit(1);
    const oldPrice = oldPkg ? parseFloat(String(oldPkg.price)) : 0;
    const newPrice = parseFloat(String(newPkg.price));
    const priceDifference = Math.max(0, newPrice - oldPrice);

    // Create upgrade request (inactive) with same expiry as old subscription
    const [sp] = await db.insert(studentPackagesTable).values({
      studentId: student.id,
      packageId: newPkg.id,
      packageName: newPkg.name,
      remainingSessions: newPkg.sessions,
      totalSessions: newPkg.sessions,
      purchasedAt: new Date(),
      expiresAt: current.expiresAt,
      isActive: false,
      upgradeFromId: current.id,
      upgradePrice: String(priceDifference),
    } as any).returning();

    res.json({
      success: true,
      isUpgrade: true,
      subscriptionId: sp.id,
      packageName: newPkg.name,
      fromPackageName: current.packageName,
      price: newPrice,
      priceDifference,
      expiresAt: current.expiresAt?.toISOString() ?? null,
      message: "تم استلام طلب الترقية. سيتم تفعيل الترقية بعد التحقق من الدفع.",
    });
  } catch (err) {
    console.error("request-upgrade error:", err);
    res.status(500).json({ error: "فشل إتمام طلب الترقية" });
  }
});

/* ─────────────────────────────────────────────
   MEMBER DASHBOARD: MY COURSES
───────────────────────────────────────────── */
router.get("/auth/student/my-courses", requireStudent, async (req, res): Promise<void> => {
  const student = (req as any).student as typeof studentsTable.$inferSelect;
  try {
    const enrollments = await db
      .select()
      .from(courseEnrollmentsTable)
      .where(eq(courseEnrollmentsTable.studentId, student.id))
      .orderBy(desc(courseEnrollmentsTable.enrolledAt));

    const courseIds = enrollments.map(e => e.courseId);
    const courses = courseIds.length > 0
      ? await db.select().from(coursesTable).where(inArray(coursesTable.id, courseIds))
      : [];

    const courseMap = new Map(courses.map(c => [c.id, c]));

    const result = enrollments.map(e => {
      const course = courseMap.get(e.courseId);
      return {
        enrollmentId: e.id,
        courseId: e.courseId,
        status: e.status,
        progress: e.progress,
        enrolledAt: e.enrolledAt.toISOString(),
        completedAt: e.completedAt?.toISOString() ?? null,
        expiresAt: e.expiresAt?.toISOString() ?? null,
        course: course ? {
          id: course.id,
          title: course.title,
          description: course.description ?? null,
          type: course.type,
          thumbnailUrl: course.thumbnailUrl ?? null,
          instructorName: course.instructorName ?? null,
          durationMinutes: course.durationMinutes,
          totalLessons: course.totalLessons,
          tags: (course.tags as string[]) ?? [],
        } : null,
      };
    });
    res.json(result);
  } catch (err) {
    console.error("my-courses error:", err);
    res.status(500).json({ error: "فشل جلب بيانات الدورات" });
  }
});

/* ─────────────────────────────────────────────
   MEMBER DASHBOARD: MY PAYMENTS
───────────────────────────────────────────── */
router.get("/auth/student/my-payments", requireStudent, async (req, res): Promise<void> => {
  const student = (req as any).student as typeof studentsTable.$inferSelect;
  try {
    const bookings = await db
      .select()
      .from(bookingsTable)
      .where(and(
        eq(bookingsTable.studentId, student.id),
        eq(bookingsTable.status, "completed")
      ))
      .orderBy(desc(bookingsTable.createdAt))
      .limit(50);

    const result = bookings.map(b => ({
      id: b.id,
      description: `جلسة مع ${b.tutorName} - ${b.subject}`,
      amount: parseFloat(String(b.price)),
      date: (b.createdAt as Date).toISOString(),
      status: "مكتملة",
      type: "booking",
      tutorName: b.tutorName,
      subject: b.subject,
    }));
    res.json(result);
  } catch (err) {
    console.error("my-payments error:", err);
    res.status(500).json({ error: "فشل جلب سجل المدفوعات" });
  }
});

/* ─────────────────────────────────────────────
   MEMBER DASHBOARD: REQUEST CANCEL AUTO-RENEWAL
───────────────────────────────────────────── */
/* ── Check if student can access a course ── */
router.get("/auth/student/course-access/:courseId", requireStudent, async (req, res): Promise<void> => {
  const student = (req as any).student as typeof studentsTable.$inferSelect;
  const courseId = parseInt(req.params.courseId, 10);
  if (isNaN(courseId)) { res.status(400).json({ error: "courseId غير صحيح" }); return; }
  const access = await checkStudentCourseAccess(student.id, courseId);
  res.json(access);
});

/* ── Student self-enroll in a course ── */
router.post("/auth/student/enroll-course", requireStudent, async (req, res): Promise<void> => {
  const student = (req as any).student as typeof studentsTable.$inferSelect;
  const { courseId } = req.body;
  if (!courseId || typeof courseId !== "number") {
    res.status(400).json({ error: "courseId مطلوب" }); return;
  }
  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, courseId));
  if (!course) { res.status(404).json({ error: "الكورس غير موجود" }); return; }

  const coursePrice = parseFloat(String(course.price ?? "0"));
  if (coursePrice > 0) {
    const access = await checkStudentCourseAccess(student.id, courseId);
    if (!access.allowed) {
      res.status(403).json({
        error: "ليس لديك صلاحية الوصول لهذا الكورس. يرجى الاشتراك في باقة تتضمنه.",
        reason: access.reason,
        requiresPackage: true,
      });
      return;
    }
  }

  const existing = await db.select().from(courseEnrollmentsTable).where(
    and(eq(courseEnrollmentsTable.studentId, student.id), eq(courseEnrollmentsTable.courseId, courseId), eq(courseEnrollmentsTable.status, "active"))
  );
  if (existing.length > 0) { res.status(409).json({ error: "أنت مسجل مسبقاً في هذا الكورس" }); return; }

  const [enrollment] = await db.insert(courseEnrollmentsTable).values({
    studentId: student.id, courseId, enrolledBy: "self", status: "active", progress: 0,
  }).returning();
  res.status(201).json({ ...enrollment, enrolledAt: enrollment.enrolledAt.toISOString(), completedAt: null, expiresAt: null });
});

/* ── Check enrollment status ── */
router.get("/auth/student/enrollment-status/:courseId", requireStudent, async (req, res): Promise<void> => {
  const student = (req as any).student as typeof studentsTable.$inferSelect;
  const courseId = parseInt(req.params.courseId, 10);
  const [enrollment] = await db.select().from(courseEnrollmentsTable).where(
    and(eq(courseEnrollmentsTable.studentId, student.id), eq(courseEnrollmentsTable.courseId, courseId), eq(courseEnrollmentsTable.status, "active"))
  );
  const access = await checkStudentCourseAccess(student.id, courseId);
  res.json({ enrolled: !!enrollment, enrollment: enrollment ?? null, access });
});

/* ── Update course progress (mark lesson complete) ── */
router.post("/auth/student/update-progress", requireStudent, async (req, res): Promise<void> => {
  const student = (req as any).student as typeof studentsTable.$inferSelect;
  const { courseId, completedLessonIds } = req.body;
  if (!courseId) { res.status(400).json({ error: "courseId مطلوب" }); return; }

  const [enrollment] = await db.select().from(courseEnrollmentsTable).where(
    and(eq(courseEnrollmentsTable.studentId, student.id), eq(courseEnrollmentsTable.courseId, courseId))
  );
  if (!enrollment) { res.status(404).json({ error: "التسجيل غير موجود" }); return; }

  const totalLessons = await db.select().from(courseLessonsTable)
    .where(and(eq(courseLessonsTable.courseId, courseId), eq(courseLessonsTable.isActive, true)));
  const total = totalLessons.length;
  const completed = Array.isArray(completedLessonIds) ? completedLessonIds.length : 0;
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
  const isCompleted = progress >= 100;

  const [updated] = await db.update(courseEnrollmentsTable)
    .set({
      progress,
      status: isCompleted ? "completed" : "active",
      completedAt: isCompleted ? new Date() : null,
    })
    .where(eq(courseEnrollmentsTable.id, enrollment.id))
    .returning();

  res.json({ progress, status: updated.status });
});

router.post("/auth/student/request-cancel-renewal", requireStudent, async (req, res): Promise<void> => {
  const student = (req as any).student as typeof studentsTable.$inferSelect;
  try {
    await db.insert(supportTicketsTable).values({
      name: student.name,
      email: student.email,
      phone: student.phone ?? undefined,
      subject: "طلب إلغاء التجديد التلقائي",
      description: `العضو ${student.name} (${student.email}) يطلب إلغاء التجديد التلقائي لاشتراكه.`,
      status: "open",
      priority: "high",
    });
    res.json({ success: true, message: "تم إرسال طلب الإلغاء بنجاح. سيتواصل معك فريقنا قريباً." });
  } catch (err) {
    console.error("cancel renewal error:", err);
    res.status(500).json({ error: "فشل إرسال الطلب" });
  }
});

export default router;
