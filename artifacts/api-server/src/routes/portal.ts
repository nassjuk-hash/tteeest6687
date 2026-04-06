import { Router, type IRouter } from "express";
import { db, studentsTable, bookingsTable, tutorsTable, reviewsTable, conversationsTable, messagesTable, paymentsTable, tutorAvailabilityTable } from "@workspace/db";
import { eq, desc, and, or } from "drizzle-orm";
import { z } from "zod";
import { studentAuthMiddleware } from "../middleware/studentAuth.js";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __uploadsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../uploads");
const avatarUploadDir = __uploadsDir;
if (!fs.existsSync(avatarUploadDir)) fs.mkdirSync(avatarUploadDir, { recursive: true });

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, avatarUploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `student_avatar_${Date.now()}${ext}`);
  },
});
const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    cb(null, allowed.includes(file.mimetype));
  },
});

async function checkBookingConflict(tutorId: number, studentId: number, date: string, duration: number): Promise<boolean> {
  const sessionStart = new Date(date).getTime();
  const sessionEnd = sessionStart + duration * 60 * 1000;

  const existing = await db
    .select()
    .from(bookingsTable)
    .where(
      and(
        or(
          eq(bookingsTable.tutorId, tutorId),
          eq(bookingsTable.studentId, studentId),
        ),
        or(
          eq(bookingsTable.status, "requested"),
          eq(bookingsTable.status, "confirmed"),
          eq(bookingsTable.status, "pending"),
        ),
      )
    );

  for (const b of existing) {
    const bStart = new Date(b.date).getTime();
    const bEnd = bStart + b.duration * 60 * 1000;
    if (sessionStart < bEnd && sessionEnd > bStart) {
      return true;
    }
  }
  return false;
}

const router: IRouter = Router();

router.use("/portal", studentAuthMiddleware);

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
    sessionType: b.sessionType as "online" | "in_person",
    status: b.status as "requested" | "pending" | "confirmed" | "completed" | "cancelled" | "rejected",
    notes: b.notes ?? null,
    recurrenceType: (b.recurrenceType ?? "none") as "none" | "weekly" | "monthly",
    recurrenceCount: b.recurrenceCount ?? 1,
    parentBookingId: b.parentBookingId ?? null,
    cancellationReason: b.cancellationReason ?? null,
    refundAmount: b.refundAmount ? parseFloat(String(b.refundAmount)) : null,
    refundStatus: (b.refundStatus ?? "none") as "none" | "full" | "partial",
    createdAt: b.createdAt.toISOString(),
  };
}

router.get("/portal/me", async (req, res): Promise<void> => {
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, req.student!.studentId));
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  res.json({
    id: student.id,
    name: student.name,
    email: student.email,
    phone: student.phone ?? null,
    totalBookings: student.totalBookings,
    totalPaid: parseFloat(String(student.totalPaid)),
    status: student.status,
    avatarUrl: student.avatarUrl ?? null,
    createdAt: student.createdAt.toISOString(),
  });
});

router.post("/portal/avatar", avatarUpload.single("avatar"), async (req, res): Promise<void> => {
  if (!req.file) { res.status(400).json({ error: "No file uploaded" }); return; }
  const avatarUrl = `/api/uploads/${req.file.filename}`;
  await db.update(studentsTable)
    .set({ avatarUrl })
    .where(eq(studentsTable.id, req.student!.studentId));
  res.json({ avatarUrl });
});

router.get("/portal/bookings", async (req, res): Promise<void> => {
  const rows = await db
    .select({ booking: bookingsTable, tutorAvatarUrl: tutorsTable.avatarUrl })
    .from(bookingsTable)
    .leftJoin(tutorsTable, eq(bookingsTable.tutorId, tutorsTable.id))
    .where(eq(bookingsTable.studentId, req.student!.studentId))
    .orderBy(desc(bookingsTable.createdAt));

  res.json(rows.map(r => ({ ...mapBooking(r.booking), tutorAvatarUrl: r.tutorAvatarUrl ?? null })));
});

router.patch("/portal/bookings/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid booking id" }); return; }

  const Body = z.object({
    notes: z.string().optional(),
  });

  const parsed = Body.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [booking] = await db.select().from(bookingsTable).where(
    and(eq(bookingsTable.id, id), eq(bookingsTable.studentId, req.student!.studentId))
  );

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const [updated] = await db.update(bookingsTable)
    .set({ notes: parsed.data.notes ?? booking.notes })
    .where(eq(bookingsTable.id, id))
    .returning();

  res.json(mapBooking(updated));
});

router.post("/portal/bookings/:id/cancel", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid booking id" }); return; }

  const Body = z.object({ reason: z.string().min(1).optional() });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [booking] = await db.select().from(bookingsTable).where(
    and(eq(bookingsTable.id, id), eq(bookingsTable.studentId, req.student!.studentId))
  );

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  if (booking.status === "completed" || booking.status === "cancelled") {
    res.status(400).json({ error: "Booking cannot be cancelled in its current state" });
    return;
  }

  const now = Date.now();
  const sessionTime = new Date(booking.date).getTime();
  const hoursUntilSession = (sessionTime - now) / (1000 * 60 * 60);

  let refundStatus: "none" | "full" | "partial" = "none";
  let refundAmount = 0;
  const price = parseFloat(String(booking.price));

  if (hoursUntilSession >= 24) {
    refundStatus = "full";
    refundAmount = price;
  } else if (hoursUntilSession >= 1) {
    refundStatus = "partial";
    refundAmount = price * 0.5;
  }

  const [updated] = await db.update(bookingsTable).set({
    status: "cancelled",
    cancellationReason: parsed.data.reason ?? "cancelled by student",
    refundStatus,
    refundAmount: refundAmount > 0 ? refundAmount.toString() : null,
  }).where(eq(bookingsTable.id, id)).returning();

  res.json(mapBooking(updated));
});

const CheckoutBody = z.object({
  tutorId: z.number().int().positive(),
  date: z.string().min(1),
  time: z.string().optional(),
  duration: z.number().int().min(30).max(480),
  sessionType: z.enum(["online", "in_person"]).default("online"),
  cardNumber: z.string().min(13).max(19),
  cardExpiry: z.string().regex(/^\d{2}\/\d{2,4}$/, "Format: MM/YY"),
  cardCvv: z.string().min(3).max(4),
  notes: z.string().optional(),
});

router.post("/portal/checkout", async (req, res): Promise<void> => {
  const parsed = CheckoutBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { tutorId, date, time, duration, sessionType, cardNumber, notes } = parsed.data;

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, req.student!.studentId));
  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, tutorId));

  if (!student || !tutor) {
    res.status(404).json({ error: "Tutor not found" });
    return;
  }

  if (tutor.status !== "active") {
    res.status(400).json({ error: "Tutor is not currently accepting bookings" });
    return;
  }

  const bookingDate = time ? `${date}T${time}:00.000Z` : date;
  const price = parseFloat(String(tutor.hourlyRate)) * (duration / 60);
  const cardLastFour = cardNumber.replace(/\s/g, "").slice(-4);

  if (time) {
    const requestedDay = new Date(bookingDate).getUTCDay();
    const requestedTime = time;
    const availabilitySlots = await db.select().from(tutorAvailabilityTable).where(
      and(
        eq(tutorAvailabilityTable.tutorId, tutor.id),
        eq(tutorAvailabilityTable.dayOfWeek, requestedDay),
        eq(tutorAvailabilityTable.isActive, true),
      )
    );

    if (availabilitySlots.length > 0) {
      const fits = availabilitySlots.some((slot) => {
        return requestedTime >= slot.startTime && requestedTime < slot.endTime;
      });
      if (!fits) {
        res.status(400).json({ error: "Requested time is outside tutor's available hours" });
        return;
      }
    }
  }

  const conflict = await checkBookingConflict(tutor.id, student.id, bookingDate, duration);
  if (conflict) {
    res.status(409).json({ error: "Booking time conflicts with an existing booking" });
    return;
  }

  const [booking, payment] = await db.transaction(async (tx) => {
    const [booking] = await tx.insert(bookingsTable).values({
      studentId: student.id,
      tutorId: tutor.id,
      studentName: student.name,
      tutorName: tutor.name,
      subject: tutor.subject,
      date: bookingDate,
      duration,
      price: price.toString(),
      sessionType,
      status: "confirmed",
      notes: notes ?? null,
      recurrenceType: "none",
      recurrenceCount: 1,
    }).returning();

    const [payment] = await tx.insert(paymentsTable).values({
      bookingId: booking.id,
      amount: price.toString(),
      cardLastFour,
      status: "completed",
    }).returning();

    await tx.update(studentsTable)
      .set({ totalBookings: student.totalBookings + 1, totalPaid: (parseFloat(String(student.totalPaid)) + price).toString() })
      .where(eq(studentsTable.id, student.id));

    await tx.update(tutorsTable)
      .set({ totalBookings: tutor.totalBookings + 1 })
      .where(eq(tutorsTable.id, tutor.id));

    return [booking, payment];
  });

  res.status(201).json({
    booking: {
      id: booking.id,
      studentId: booking.studentId,
      tutorId: booking.tutorId,
      studentName: booking.studentName,
      tutorName: booking.tutorName,
      subject: booking.subject,
      date: booking.date,
      duration: booking.duration,
      price: parseFloat(String(booking.price)),
      sessionType: booking.sessionType,
      status: booking.status,
      notes: booking.notes ?? null,
      createdAt: booking.createdAt.toISOString(),
    },
    payment: {
      id: payment.id,
      amount: parseFloat(String(payment.amount)),
      cardLastFour: payment.cardLastFour,
      status: payment.status,
      createdAt: payment.createdAt.toISOString(),
    },
  });
});

router.post("/portal/reviews", async (req, res): Promise<void> => {
  const Body = z.object({
    bookingId: z.number().int().positive(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().min(1),
  });

  const parsed = Body.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [booking] = await db.select().from(bookingsTable).where(
    and(
      eq(bookingsTable.id, parsed.data.bookingId),
      eq(bookingsTable.studentId, req.student!.studentId)
    )
  );

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  if (booking.status !== "completed") {
    res.status(400).json({ error: "Can only review completed sessions" });
    return;
  }

  const existing = await db.select().from(reviewsTable).where(
    and(eq(reviewsTable.bookingId, parsed.data.bookingId), eq(reviewsTable.studentId, req.student!.studentId))
  );

  if (existing.length > 0 && !existing[0].isPending) {
    res.status(409).json({ error: "Review already submitted for this booking" });
    return;
  }

  let review;
  if (existing.length > 0 && existing[0].isPending) {
    const [updated] = await db.update(reviewsTable).set({
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      isPending: false,
      isVisible: true,
    }).where(eq(reviewsTable.id, existing[0].id)).returning();
    review = updated;
  } else {
    const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, req.student!.studentId));
    const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, booking.tutorId));
    const [created] = await db.insert(reviewsTable).values({
      tutorId: booking.tutorId,
      studentId: req.student!.studentId,
      bookingId: booking.id,
      tutorName: tutor?.name ?? booking.tutorName,
      studentName: student?.name ?? booking.studentName,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      isPending: false,
      isVisible: true,
    }).returning();
    review = created;
  }

  res.status(201).json({
    id: review.id,
    tutorId: review.tutorId,
    studentId: review.studentId,
    bookingId: review.bookingId ?? null,
    tutorName: review.tutorName,
    studentName: review.studentName,
    rating: review.rating,
    comment: review.comment,
    isVisible: review.isVisible,
    createdAt: review.createdAt.toISOString(),
  });
});

router.post("/portal/conversations/start", async (req, res): Promise<void> => {
  const Body = z.object({ tutorId: z.number() });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "tutorId required" }); return; }

  const studentId = req.student!.studentId;
  const { tutorId } = parsed.data;

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));
  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, tutorId));
  if (!tutor) { res.status(404).json({ error: "Tutor not found" }); return; }

  const existing = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.studentId, studentId), eq(conversationsTable.tutorId, tutorId)));

  if (existing.length > 0) {
    res.json({ id: existing[0].id });
    return;
  }

  const [conv] = await db.insert(conversationsTable).values({
    studentId,
    tutorId,
    studentName: student?.name ?? "",
    tutorName: tutor.name,
    lastMessage: null,
    lastMessageAt: new Date(),
    unreadCount: 0,
  }).returning();

  res.json({ id: conv.id });
});

router.get("/portal/conversations", async (req, res): Promise<void> => {
  const rows = await db
    .select({ conv: conversationsTable, tutorAvatarUrl: tutorsTable.avatarUrl, studentAvatarUrl: studentsTable.avatarUrl })
    .from(conversationsTable)
    .leftJoin(tutorsTable, eq(conversationsTable.tutorId, tutorsTable.id))
    .leftJoin(studentsTable, eq(conversationsTable.studentId, studentsTable.id))
    .where(eq(conversationsTable.studentId, req.student!.studentId))
    .orderBy(desc(conversationsTable.lastMessageAt));

  res.json(rows.map(({ conv: c, tutorAvatarUrl, studentAvatarUrl }) => ({
    id: c.id,
    studentId: c.studentId,
    tutorId: c.tutorId,
    studentName: c.studentName,
    tutorName: c.tutorName,
    lastMessage: c.lastMessage ?? null,
    lastMessageAt: c.lastMessageAt ? c.lastMessageAt.toISOString() : null,
    unreadCount: c.studentUnreadCount ?? 0,
    tutorAvatarUrl: tutorAvatarUrl ?? null,
    studentAvatarUrl: studentAvatarUrl ?? null,
  })));
});

router.post("/portal/conversations/:conversationId/messages", async (req, res): Promise<void> => {
  const conversationId = parseInt(req.params.conversationId, 10);
  if (isNaN(conversationId)) { res.status(400).json({ error: "Invalid conversation id" }); return; }

  const Body = z.object({ content: z.string().min(1) });
  const parsed = Body.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [conversation] = await db.select().from(conversationsTable).where(
    and(eq(conversationsTable.id, conversationId), eq(conversationsTable.studentId, req.student!.studentId))
  );

  if (!conversation) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const [message] = await db.insert(messagesTable).values({
    conversationId,
    senderId: req.student!.studentId,
    senderType: "student",
    content: parsed.data.content,
    isRead: 0,
  }).returning();

  await db.update(conversationsTable).set({
    lastMessage: parsed.data.content,
    lastMessageAt: new Date(),
  }).where(eq(conversationsTable.id, conversationId));

  res.status(201).json({
    id: message.id,
    conversationId: message.conversationId,
    senderId: message.senderId,
    senderType: message.senderType,
    content: message.content,
    sentAt: message.sentAt.toISOString(),
    isRead: message.isRead === 1,
  });
});

export default router;
