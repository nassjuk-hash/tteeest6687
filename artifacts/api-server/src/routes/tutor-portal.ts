import { Router, type IRouter } from "express";
import { db, bookingsTable, tutorsTable, studentsTable, reviewsTable, transactionsTable, tutorAvailabilityTable, conversationsTable, messagesTable, withdrawalsTable } from "@workspace/db";
import { eq, desc, sql, and, asc } from "drizzle-orm";
import { z } from "zod";
import { tutorAuthMiddleware } from "../middleware/tutorAuth.js";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const tutorAvatarDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../uploads");
if (!fs.existsSync(tutorAvatarDir)) fs.mkdirSync(tutorAvatarDir, { recursive: true });

const tutorAvatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, tutorAvatarDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `tutor_avatar_${Date.now()}${ext}`);
  },
});
const tutorAvatarUpload = multer({
  storage: tutorAvatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    cb(null, allowed.includes(file.mimetype));
  },
});

const router: IRouter = Router();
router.use("/tutor", tutorAuthMiddleware);

router.get("/tutor/portal/stats", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;

  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, tutorId));

  const bookings = await db.select().from(bookingsTable).where(eq(bookingsTable.tutorId, tutorId));
  const completedBookings = bookings.filter(b => b.status === "completed");
  const pendingBookings = bookings.filter(b => b.status === "pending");
  const upcomingBookings = bookings.filter(b => b.status === "confirmed");

  const grossEarnings = completedBookings.reduce((sum, b) => sum + Number(b.price), 0);
  const commissionRate = Number(tutor?.commissionRate ?? 20) / 100;
  const netEarnings = grossEarnings * (1 - commissionRate);

  const [{ count: totalStudents }] = await db
    .select({ count: sql<number>`count(distinct student_id)::int` })
    .from(bookingsTable)
    .where(eq(bookingsTable.tutorId, tutorId));

  res.json({
    totalBookings: bookings.length,
    completedSessions: completedBookings.length,
    pendingRequests: pendingBookings.length,
    upcomingSessions: upcomingBookings.length,
    totalStudents,
    grossEarnings,
    netEarnings,
    rating: Number(tutor?.rating ?? 0),
    commissionRate: Number(tutor?.commissionRate ?? 20),
  });
});

router.post("/tutor/avatar", tutorAvatarUpload.single("avatar"), async (req, res): Promise<void> => {
  if (!req.file) { res.status(400).json({ error: "No file uploaded" }); return; }
  const avatarUrl = `/api/uploads/${req.file.filename}`;
  await db.update(tutorsTable)
    .set({ avatarUrl })
    .where(eq(tutorsTable.id, req.tutor!.tutorId));
  res.json({ avatarUrl });
});

router.get("/tutor/portal/bookings", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const { status } = req.query as { status?: string };

  const bookings = await db
    .select({
      id: bookingsTable.id,
      studentId: bookingsTable.studentId,
      studentName: bookingsTable.studentName,
      studentEmail: studentsTable.email,
      subject: bookingsTable.subject,
      date: bookingsTable.date,
      duration: bookingsTable.duration,
      status: bookingsTable.status,
      type: bookingsTable.sessionType,
      price: bookingsTable.price,
      notes: bookingsTable.notes,
      location: bookingsTable.location,
      meetingLink: bookingsTable.meetingLink,
      createdAt: bookingsTable.createdAt,
    })
    .from(bookingsTable)
    .leftJoin(studentsTable, eq(bookingsTable.studentId, studentsTable.id))
    .where(
      status
        ? and(eq(bookingsTable.tutorId, tutorId), eq(bookingsTable.status, status))
        : eq(bookingsTable.tutorId, tutorId)
    )
    .orderBy(desc(bookingsTable.createdAt));

  res.json(bookings.map(b => ({ ...b, price: Number(b.price) })));
});

router.patch("/tutor/portal/bookings/:id/confirm", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const id = Number(req.params.id);

  const [booking] = await db.select().from(bookingsTable)
    .where(and(eq(bookingsTable.id, id), eq(bookingsTable.tutorId, tutorId)));
  if (!booking) { res.status(404).json({ error: "الحجز غير موجود" }); return; }
  if (booking.status !== "pending") { res.status(400).json({ error: "يمكن تأكيد الحجوزات المعلقة فقط" }); return; }

  const [updated] = await db.update(bookingsTable)
    .set({ status: "confirmed" })
    .where(eq(bookingsTable.id, id))
    .returning();
  res.json(updated);
});

router.patch("/tutor/portal/bookings/:id/cancel", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const id = Number(req.params.id);

  const [booking] = await db.select().from(bookingsTable)
    .where(and(eq(bookingsTable.id, id), eq(bookingsTable.tutorId, tutorId)));
  if (!booking) { res.status(404).json({ error: "الحجز غير موجود" }); return; }

  const [updated] = await db.update(bookingsTable)
    .set({ status: "cancelled" })
    .where(eq(bookingsTable.id, id))
    .returning();
  res.json(updated);
});

router.patch("/tutor/portal/bookings/:id/complete", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const id = Number(req.params.id);
  const Body = z.object({ location: z.string().optional() });
  const parsed = Body.safeParse(req.body);

  const [booking] = await db.select().from(bookingsTable)
    .where(and(eq(bookingsTable.id, id), eq(bookingsTable.tutorId, tutorId)));
  if (!booking) { res.status(404).json({ error: "الحجز غير موجود" }); return; }
  if (booking.status !== "confirmed") { res.status(400).json({ error: "يمكن إكمال الحجوزات المؤكدة فقط" }); return; }

  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, tutorId));
  const commissionRate = Number(tutor?.commissionRate ?? 20) / 100;
  const price = Number(booking.price);
  const commission = price * commissionRate;
  const tutorEarning = price - commission;

  const updateData: Record<string, unknown> = { status: "completed" };
  if (parsed.success && parsed.data.location) updateData.location = parsed.data.location;
  await db.update(bookingsTable).set(updateData).where(eq(bookingsTable.id, id));

  await db.update(tutorsTable)
    .set({ totalBookings: sql`total_bookings + 1` })
    .where(eq(tutorsTable.id, tutorId));

  await db.insert(transactionsTable).values([
    {
      type: "payment",
      amount: String(price),
      description: `دفع مقابل الجلسة #${id}`,
      bookingId: id,
      studentId: booking.studentId,
      tutorId,
    },
    {
      type: "commission",
      amount: String(-commission),
      description: `عمولة المنصة للجلسة #${id}`,
      bookingId: id,
      tutorId,
    },
  ]);

  res.json({ success: true });
});

router.get("/tutor/portal/earnings", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;

  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, tutorId));
  const commissionRate = Number(tutor?.commissionRate ?? 20) / 100;

  const completedBookings = await db.select({
    id: bookingsTable.id,
    price: bookingsTable.price,
    date: bookingsTable.date,
    studentId: bookingsTable.studentId,
    studentName: studentsTable.name,
    subject: bookingsTable.subject,
  })
    .from(bookingsTable)
    .leftJoin(studentsTable, eq(bookingsTable.studentId, studentsTable.id))
    .where(and(eq(bookingsTable.tutorId, tutorId), eq(bookingsTable.status, "completed")))
    .orderBy(desc(bookingsTable.date));

  const transactions = completedBookings.map(b => ({
    ...b,
    gross: Number(b.price),
    commission: Number(b.price) * commissionRate,
    net: Number(b.price) * (1 - commissionRate),
  }));

  const totalGross = transactions.reduce((s, t) => s + t.gross, 0);
  const totalCommission = transactions.reduce((s, t) => s + t.commission, 0);
  const totalNet = transactions.reduce((s, t) => s + t.net, 0);

  res.json({
    summary: {
      totalGross,
      totalCommission,
      totalNet,
      commissionRate: Number(tutor?.commissionRate ?? 20),
    },
    transactions,
  });
});

router.get("/tutor/portal/reviews", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;

  const reviews = await db.select({
    id: reviewsTable.id,
    rating: reviewsTable.rating,
    comment: reviewsTable.comment,
    studentName: studentsTable.name,
    createdAt: reviewsTable.createdAt,
    bookingId: reviewsTable.bookingId,
  })
    .from(reviewsTable)
    .leftJoin(studentsTable, eq(reviewsTable.studentId, studentsTable.id))
    .where(eq(reviewsTable.tutorId, tutorId))
    .orderBy(desc(reviewsTable.createdAt));

  const avg = reviews.length > 0
    ? reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length
    : 0;

  res.json({
    averageRating: Math.round(avg * 10) / 10,
    totalReviews: reviews.length,
    reviews,
  });
});

router.get("/tutor/portal/students", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;

  const rows = await db
    .select({
      studentId: bookingsTable.studentId,
      studentName: studentsTable.name,
      studentEmail: studentsTable.email,
      studentAvatarUrl: studentsTable.avatarUrl,
      totalSessions: sql<number>`count(*)::int`,
      lastSession: sql<string>`max(${bookingsTable.date})`,
      totalSpent: sql<number>`sum(${bookingsTable.price})::numeric`,
    })
    .from(bookingsTable)
    .leftJoin(studentsTable, eq(bookingsTable.studentId, studentsTable.id))
    .where(eq(bookingsTable.tutorId, tutorId))
    .groupBy(bookingsTable.studentId, studentsTable.name, studentsTable.email, studentsTable.avatarUrl)
    .orderBy(desc(sql`count(*)`));

  res.json(rows.map(r => ({ ...r, totalSpent: Number(r.totalSpent ?? 0), studentAvatarUrl: r.studentAvatarUrl ?? null })));
});

router.get("/tutor/portal/availability", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const slots = await db.select().from(tutorAvailabilityTable)
    .where(eq(tutorAvailabilityTable.tutorId, tutorId))
    .orderBy(tutorAvailabilityTable.dayOfWeek, tutorAvailabilityTable.startTime);
  res.json(slots);
});

router.post("/tutor/portal/availability", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const SlotBody = z.object({
    dayOfWeek: z.number().min(0).max(6),
    startTime: z.string(),
    endTime: z.string(),
  });
  const parsed = SlotBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "بيانات غير صحيحة" }); return; }

  const [slot] = await db.insert(tutorAvailabilityTable)
    .values({ tutorId, ...parsed.data })
    .returning();
  res.status(201).json(slot);
});

router.delete("/tutor/portal/availability/:id", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const id = Number(req.params.id);
  await db.delete(tutorAvailabilityTable)
    .where(and(eq(tutorAvailabilityTable.id, id), eq(tutorAvailabilityTable.tutorId, tutorId)));
  res.json({ success: true });
});

router.patch("/tutor/portal/bookings/:id", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const id = Number(req.params.id);
  const EditBody = z.object({
    notes: z.string().optional(),
    date: z.string().optional(),
    duration: z.number().int().min(15).optional(),
  });
  const parsed = EditBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "بيانات غير صحيحة" }); return; }

  const [booking] = await db.select().from(bookingsTable)
    .where(and(eq(bookingsTable.id, id), eq(bookingsTable.tutorId, tutorId)));
  if (!booking) { res.status(404).json({ error: "الحجز غير موجود" }); return; }

  const [updated] = await db.update(bookingsTable)
    .set(parsed.data)
    .where(eq(bookingsTable.id, id))
    .returning();
  res.json(updated);
});

router.patch("/tutor/portal/bookings/:id/location", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const id = Number(req.params.id);
  const Body = z.object({ location: z.string().min(1).max(500) });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "الموقع غير صحيح" }); return; }

  const [booking] = await db.select().from(bookingsTable)
    .where(and(eq(bookingsTable.id, id), eq(bookingsTable.tutorId, tutorId)));
  if (!booking) { res.status(404).json({ error: "الحجز غير موجود" }); return; }

  const [updated] = await db.update(bookingsTable)
    .set({ location: parsed.data.location })
    .where(eq(bookingsTable.id, id))
    .returning();
  res.json({ id: updated.id, location: updated.location });
});

router.post("/tutor/portal/bookings/:id/meeting", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const id = Number(req.params.id);

  const [booking] = await db.select().from(bookingsTable)
    .where(and(eq(bookingsTable.id, id), eq(bookingsTable.tutorId, tutorId)));
  if (!booking) { res.status(404).json({ error: "الحجز غير موجود" }); return; }
  if (booking.sessionType !== "online") { res.status(400).json({ error: "هذا الحجز حضوري وليس أونلاين" }); return; }

  const existingLink = booking.meetingLink;
  if (existingLink) { res.json({ meetingLink: existingLink, isNew: false }); return; }

  const roomCode = `thiqaedu-${id}-${Math.random().toString(36).slice(2, 8)}`;
  const meetingLink = `https://meet.jit.si/${roomCode}`;

  await db.update(bookingsTable).set({ meetingLink }).where(eq(bookingsTable.id, id));
  res.json({ meetingLink, isNew: true });
});

router.get("/tutor/portal/conversations", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const rows = await db
    .select({ conv: conversationsTable, studentAvatarUrl: studentsTable.avatarUrl })
    .from(conversationsTable)
    .leftJoin(studentsTable, eq(conversationsTable.studentId, studentsTable.id))
    .where(eq(conversationsTable.tutorId, tutorId))
    .orderBy(desc(conversationsTable.lastMessageAt));
  res.json(rows.map(({ conv: c, studentAvatarUrl }) => ({
    ...c,
    unreadCount: c.tutorUnreadCount ?? 0,
    studentAvatarUrl: studentAvatarUrl ?? null,
  })));
});

router.post("/tutor/portal/conversations", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const Body = z.object({ studentId: z.number().int() });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "بيانات غير صحيحة" }); return; }

  const { studentId } = parsed.data;
  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, tutorId));
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));
  if (!student) { res.status(404).json({ error: "الطالب غير موجود" }); return; }

  const [existing] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.tutorId, tutorId), eq(conversationsTable.studentId, studentId)));
  if (existing) { res.json(existing); return; }

  const [conv] = await db.insert(conversationsTable).values({
    tutorId,
    studentId,
    tutorName: tutor.name,
    studentName: student.name,
  }).returning();
  res.status(201).json(conv);
});

router.get("/tutor/portal/conversations/:id/messages", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const id = Number(req.params.id);
  const [conv] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.id, id), eq(conversationsTable.tutorId, tutorId)));
  if (!conv) { res.status(404).json({ error: "المحادثة غير موجودة" }); return; }

  const msgs = await db.select().from(messagesTable)
    .where(eq(messagesTable.conversationId, id))
    .orderBy(asc(messagesTable.sentAt));

  await db.update(messagesTable)
    .set({ isRead: 1 })
    .where(and(eq(messagesTable.conversationId, id), eq(messagesTable.senderType, "student")));

  // Reset tutor's unread count (messages from admin/student that tutor hasn't read)
  await db.update(conversationsTable)
    .set({ tutorUnreadCount: 0 })
    .where(eq(conversationsTable.id, id));

  res.json({ conversation: conv, messages: msgs });
});

router.post("/tutor/portal/conversations/:id/messages", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const id = Number(req.params.id);
  const Body = z.object({ content: z.string().min(1).max(2000) });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "الرسالة فارغة" }); return; }

  const [conv] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.id, id), eq(conversationsTable.tutorId, tutorId)));
  if (!conv) { res.status(404).json({ error: "المحادثة غير موجودة" }); return; }

  const [msg] = await db.insert(messagesTable).values({
    conversationId: id,
    senderId: tutorId,
    senderType: "tutor",
    content: parsed.data.content,
  }).returning();

  await db.update(conversationsTable).set({
    lastMessage: parsed.data.content,
    lastMessageAt: new Date(),
    unreadCount: sql`${conversationsTable.unreadCount} + 1`,
    studentUnreadCount: sql`${conversationsTable.studentUnreadCount} + 1`,
  }).where(eq(conversationsTable.id, id));

  res.status(201).json(msg);
});

router.get("/tutor/portal/withdrawals", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const list = await db.select().from(withdrawalsTable)
    .where(eq(withdrawalsTable.tutorId, tutorId))
    .orderBy(desc(withdrawalsTable.requestedAt));
  res.json(list.map(w => ({
    id: w.id,
    amount: parseFloat(String(w.amount)),
    status: w.status,
    transferMethod: w.transferMethod ?? null,
    transferDetails: w.transferDetails ? (() => { try { return JSON.parse(w.transferDetails!); } catch { return w.transferDetails; } })() : null,
    requestedAt: w.requestedAt.toISOString(),
    processedAt: w.processedAt ? w.processedAt.toISOString() : null,
    rejectionNote: w.rejectionNote ?? null,
    receiptUrl: w.receiptUrl ?? null,
  })));
});

router.post("/tutor/portal/withdrawals", async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const Body = z.object({
    amount: z.number().positive(),
    transferMethod: z.enum(["bank", "stc_pay", "paypal"]),
    transferDetails: z.record(z.string()).optional(),
  });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "بيانات غير صحيحة" }); return; }

  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, tutorId));
  if (!tutor) { res.status(404).json({ error: "المدرس غير موجود" }); return; }

  const [w] = await db.insert(withdrawalsTable).values({
    tutorId,
    tutorName: tutor.name,
    amount: String(parsed.data.amount),
    transferMethod: parsed.data.transferMethod,
    transferDetails: parsed.data.transferDetails ? JSON.stringify(parsed.data.transferDetails) : null,
  }).returning();

  res.status(201).json({
    id: w.id,
    amount: parseFloat(String(w.amount)),
    status: w.status,
    transferMethod: w.transferMethod,
    transferDetails: w.transferDetails ? JSON.parse(w.transferDetails) : null,
    requestedAt: w.requestedAt.toISOString(),
  });
});

export default router;

