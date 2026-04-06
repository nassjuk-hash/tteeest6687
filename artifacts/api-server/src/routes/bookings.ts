import { Router, type IRouter } from "express";
import { db, bookingsTable, studentsTable, tutorsTable, transactionsTable, reviewsTable, studentPackagesTable, bookingHistoryTable, packagesTable } from "@workspace/db";
import { eq, sql, desc, and, or } from "drizzle-orm";
import {
  ListBookingsQueryParams,
  ListBookingsResponse,
  CreateBookingBody,
} from "@workspace/api-zod";
import { z } from "zod";

const VALID_BOOKING_STATUSES = ["requested", "pending", "confirmed", "completed", "cancelled", "rejected"] as const;
type BookingStatus = typeof VALID_BOOKING_STATUSES[number];

const router: IRouter = Router();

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
    studentPackageId: b.studentPackageId ?? null,
    meetingLink: b.meetingLink ?? null,
    location: b.location ?? null,
    createdAt: b.createdAt.toISOString(),
  };
}

function addWeeks(dateStr: string, weeks: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + weeks * 7);
  return d.toISOString();
}

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
}

async function checkConflict(tutorId: number, studentId: number, date: string, duration: number, excludeId?: number): Promise<boolean> {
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
    if (excludeId && b.id === excludeId) continue;
    const bStart = new Date(b.date).getTime();
    const bEnd = bStart + b.duration * 60 * 1000;
    if (sessionStart < bEnd && sessionEnd > bStart) {
      return true;
    }
  }
  return false;
}

async function logHistory(bookingId: number, changedBy: string, fromStatus: string | null, toStatus: string, note?: string) {
  await db.insert(bookingHistoryTable).values({
    bookingId,
    changedBy,
    fromStatus,
    toStatus,
    note: note ?? null,
  });
}

router.get("/bookings", async (req, res): Promise<void> => {
  const params = ListBookingsQueryParams.parse(req.query);
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const offset = (page - 1) * limit;

  const conditions: ReturnType<typeof eq>[] = [];
  if (params.status && params.status !== "all") {
    conditions.push(eq(bookingsTable.status, params.status));
  }
  if (params.tutorId) {
    conditions.push(eq(bookingsTable.tutorId, params.tutorId));
  }
  if (params.studentId) {
    conditions.push(eq(bookingsTable.studentId, params.studentId));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [bookings, [{ count }]] = await Promise.all([
    db.select().from(bookingsTable).where(whereClause).orderBy(desc(bookingsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(bookingsTable).where(whereClause),
  ]);

  res.json(ListBookingsResponse.parse({
    bookings: bookings.map(mapBooking),
    total: count,
    page,
    limit,
  }));
});

router.post("/bookings", async (req, res): Promise<void> => {
  const ExtendedCreateBookingBody = CreateBookingBody.extend({
    recurrenceType: z.enum(["none", "weekly", "monthly"]).default("none"),
    recurrenceCount: z.number().int().min(1).max(52).optional(),
    studentPackageId: z.number().int().optional(),
  });

  const parsed = ExtendedCreateBookingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.studentId));
  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, parsed.data.tutorId));

  if (!student || !tutor) {
    res.status(404).json({ error: "Student or tutor not found" });
    return;
  }

  const { recurrenceType, recurrenceCount, studentPackageId, ...bookingData } = parsed.data;
  const count = recurrenceType !== "none" ? (recurrenceCount ?? 1) : 1;

  let studentPackage: typeof studentPackagesTable.$inferSelect | undefined;
  if (studentPackageId) {
    const [sp] = await db.select().from(studentPackagesTable).where(eq(studentPackagesTable.id, studentPackageId));
    const now = new Date();
    if (
      !sp ||
      !sp.isActive ||
      sp.studentId !== parsed.data.studentId ||
      sp.remainingSessions < count ||
      (sp.expiresAt != null && sp.expiresAt <= now)
    ) {
      res.status(400).json({ error: "Invalid, expired, or insufficient package sessions, or package does not belong to this student" });
      return;
    }
    studentPackage = sp;
  }

  const price = parseFloat(String(tutor.hourlyRate)) * (bookingData.duration / 60);

  const conflict = await checkConflict(bookingData.tutorId, bookingData.studentId, bookingData.date, bookingData.duration);
  if (conflict) {
    res.status(409).json({ error: "Booking time conflicts with an existing booking" });
    return;
  }

  const dates: string[] = [bookingData.date];
  for (let i = 1; i < count; i++) {
    if (recurrenceType === "weekly") {
      dates.push(addWeeks(bookingData.date, i));
    } else if (recurrenceType === "monthly") {
      dates.push(addMonths(bookingData.date, i));
    }
  }

  for (let i = 1; i < dates.length; i++) {
    const conflict = await checkConflict(bookingData.tutorId, bookingData.studentId, dates[i], bookingData.duration);
    if (conflict) {
      res.status(409).json({ error: `Booking time conflicts for recurrence ${i + 1} (${dates[i]})` });
      return;
    }
  }

  const { firstBooking, childBookings } = await db.transaction(async (tx) => {
    const [firstBooking] = await tx.insert(bookingsTable).values({
      ...bookingData,
      studentName: student.name,
      tutorName: tutor.name,
      subject: tutor.subject,
      price: price.toString(),
      status: "requested",
      recurrenceType,
      recurrenceCount: count > 1 ? count : 1,
      studentPackageId: studentPackageId ?? null,
    }).returning();

    await tx.insert(bookingHistoryTable).values({
      bookingId: firstBooking.id,
      changedBy: "student",
      fromStatus: null,
      toStatus: "requested",
      note: null,
    });

    const childBookings: (typeof bookingsTable.$inferSelect)[] = [];
    for (let i = 1; i < dates.length; i++) {
      const [child] = await tx.insert(bookingsTable).values({
        ...bookingData,
        date: dates[i],
        studentName: student.name,
        tutorName: tutor.name,
        subject: tutor.subject,
        price: price.toString(),
        status: "requested",
        recurrenceType,
        recurrenceCount: count,
        parentBookingId: firstBooking.id,
        studentPackageId: studentPackageId ?? null,
      }).returning();
      await tx.insert(bookingHistoryTable).values({
        bookingId: child.id,
        changedBy: "student",
        fromStatus: null,
        toStatus: "requested",
        note: null,
      });
      childBookings.push(child);
    }

    if (studentPackage) {
      await tx.update(studentPackagesTable)
        .set({ remainingSessions: studentPackage.remainingSessions - count })
        .where(eq(studentPackagesTable.id, studentPackage.id));
    }

    if (!studentPackage) {
      await tx.insert(transactionsTable).values({
        type: "payment",
        amount: (price * count).toString(),
        description: `حجز ${count > 1 ? count + " جلسات" : "جلسة"} مع ${tutor.name}`,
        relatedEntityId: tutor.id,
        relatedEntityType: "tutor",
      });
    }

    await tx.update(studentsTable).set({
      totalBookings: student.totalBookings + count,
      totalPaid: (parseFloat(String(student.totalPaid)) + price * count).toString(),
    }).where(eq(studentsTable.id, student.id));
    await tx.update(tutorsTable).set({ totalBookings: tutor.totalBookings + count }).where(eq(tutorsTable.id, tutor.id));

    return { firstBooking, childBookings };
  });

  res.status(201).json({
    booking: mapBooking(firstBooking),
    recurrences: childBookings.map(mapBooking),
  });
});

router.get("/bookings/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.json(mapBooking(booking));
});

router.patch("/bookings/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const Body = z.object({ status: z.enum(VALID_BOOKING_STATUSES) });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_BOOKING_STATUSES.join(", ")}` });
    return;
  }

  const [existing] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const [booking] = await db.update(bookingsTable).set({ status: parsed.data.status }).where(eq(bookingsTable.id, id)).returning();
  await logHistory(id, "admin", existing.status, parsed.data.status);

  res.json(mapBooking(booking));
});

router.get("/bookings/:id/history", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const history = await db.select().from(bookingHistoryTable)
    .where(eq(bookingHistoryTable.bookingId, id))
    .orderBy(desc(bookingHistoryTable.createdAt));

  res.json(history.map(h => ({
    id: h.id,
    bookingId: h.bookingId,
    changedBy: h.changedBy,
    fromStatus: h.fromStatus ?? null,
    toStatus: h.toStatus,
    note: h.note ?? null,
    createdAt: h.createdAt.toISOString(),
  })));
});

router.post("/bookings/:id/confirm", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }
  if (booking.status !== "requested" && booking.status !== "pending") {
    res.status(400).json({ error: "Booking cannot be confirmed in its current state" });
    return;
  }
  const [updated] = await db.update(bookingsTable).set({ status: "confirmed" }).where(eq(bookingsTable.id, id)).returning();
  await logHistory(id, "tutor", booking.status, "confirmed");
  res.json(mapBooking(updated));
});

router.post("/bookings/:id/reject", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const Body = z.object({ note: z.string().optional() });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }
  if (booking.status !== "requested" && booking.status !== "pending") {
    res.status(400).json({ error: "Booking cannot be rejected in its current state" });
    return;
  }
  const [updated] = await db.update(bookingsTable).set({ status: "rejected" }).where(eq(bookingsTable.id, id)).returning();
  await logHistory(id, "tutor", booking.status, "rejected", parsed.data.note);
  res.json(mapBooking(updated));
});

router.get("/bookings/:id/cancel-preview", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const bookingDate = new Date(booking.date);
  const now = new Date();
  const hoursUntilSession = (bookingDate.getTime() - now.getTime()) / (1000 * 60 * 60);
  const bookingPrice = parseFloat(String(booking.price));

  let refundStatus: "none" | "full" | "partial" = "none";
  let refundAmount = 0;

  if (hoursUntilSession >= 24) {
    refundStatus = "full";
    refundAmount = bookingPrice;
  } else if (hoursUntilSession >= 1) {
    refundStatus = "partial";
    refundAmount = bookingPrice * 0.5;
  } else {
    refundStatus = "none";
    refundAmount = 0;
  }

  res.json({
    refundAmount,
    refundStatus,
    bookingPrice,
    hoursUntilSession,
  });
});

router.post("/bookings/:id/cancel", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const Body = z.object({ reason: z.string().min(1), cancelledBy: z.string().optional() });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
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
    cancellationReason: parsed.data.reason,
    refundStatus,
    refundAmount: refundAmount > 0 ? refundAmount.toString() : null,
  }).where(eq(bookingsTable.id, id)).returning();

  await logHistory(id, parsed.data.cancelledBy ?? "admin", booking.status, "cancelled", parsed.data.reason);

  if (refundAmount > 0) {
    await db.insert(transactionsTable).values({
      type: "refund",
      amount: refundAmount.toString(),
      description: `استرداد ${refundStatus === "full" ? "كامل" : "جزئي"} للحجز #${id}`,
      relatedEntityId: id,
      relatedEntityType: "booking",
    });
  }

  res.json(mapBooking(updated));
});

router.post("/bookings/:id/complete", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }
  if (booking.status !== "confirmed") {
    res.status(400).json({ error: "Only confirmed bookings can be completed" });
    return;
  }

  const [updated] = await db.update(bookingsTable).set({ status: "completed" }).where(eq(bookingsTable.id, id)).returning();
  await logHistory(id, "system", "confirmed", "completed");

  await db.insert(reviewsTable).values({
    tutorId: booking.tutorId,
    studentId: booking.studentId,
    bookingId: booking.id,
    tutorName: booking.tutorName,
    studentName: booking.studentName,
    rating: 0,
    comment: "",
    isPending: true,
    isVisible: false,
  });

  res.json(mapBooking(updated));
});

router.get("/student-packages", async (req, res): Promise<void> => {
  const studentId = parseInt(String(req.query.studentId), 10);
  if (!studentId) {
    res.status(400).json({ error: "studentId is required" });
    return;
  }

  const pkgs = await db.select().from(studentPackagesTable)
    .where(and(eq(studentPackagesTable.studentId, studentId), eq(studentPackagesTable.isActive, true)))
    .orderBy(desc(studentPackagesTable.purchasedAt));

  res.json(pkgs.map(p => ({
    id: p.id,
    studentId: p.studentId,
    packageId: p.packageId,
    packageName: p.packageName,
    remainingSessions: p.remainingSessions,
    totalSessions: p.totalSessions,
    purchasedAt: p.purchasedAt.toISOString(),
    expiresAt: p.expiresAt ? p.expiresAt.toISOString() : null,
    isActive: p.isActive,
  })));
});

// ── Replace tutor ────────────────────────────────────────────────────────────
router.patch("/bookings/:id/replace-tutor", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const Body = z.object({ tutorId: z.number().int(), reason: z.string().optional() });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }
  if (booking.status === "completed" || booking.status === "cancelled") {
    res.status(400).json({ error: "Cannot replace tutor on a completed or cancelled booking" }); return;
  }

  const [newTutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, parsed.data.tutorId));
  if (!newTutor) { res.status(404).json({ error: "Tutor not found" }); return; }

  const newPrice = parseFloat(String(newTutor.hourlyRate)) * (booking.duration / 60);

  const [updated] = await db.update(bookingsTable).set({
    tutorId: newTutor.id,
    tutorName: newTutor.name,
    subject: newTutor.subject,
    price: newPrice.toString(),
  }).where(eq(bookingsTable.id, id)).returning();

  await logHistory(id, "admin", booking.status, booking.status,
    `تم استبدال المدرس من ${booking.tutorName} إلى ${newTutor.name}${parsed.data.reason ? ` — السبب: ${parsed.data.reason}` : ""}`);

  res.json(mapBooking(updated));
});

// ── Reschedule ────────────────────────────────────────────────────────────────
router.patch("/bookings/:id/reschedule", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const Body = z.object({ date: z.string(), reason: z.string().optional() });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }
  if (booking.status === "completed" || booking.status === "cancelled") {
    res.status(400).json({ error: "Cannot reschedule a completed or cancelled booking" }); return;
  }

  const conflict = await checkConflict(booking.tutorId, booking.studentId, parsed.data.date, booking.duration, id);
  if (conflict) { res.status(409).json({ error: "New time conflicts with an existing booking" }); return; }

  const [updated] = await db.update(bookingsTable).set({ date: parsed.data.date }).where(eq(bookingsTable.id, id)).returning();

  await logHistory(id, "admin", booking.status, booking.status,
    `تم تغيير الموعد${parsed.data.reason ? ` — السبب: ${parsed.data.reason}` : ""}`);

  res.json(mapBooking(updated));
});

// ── Update notes ─────────────────────────────────────────────────────────────
router.patch("/bookings/:id/notes", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const Body = z.object({ notes: z.string() });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }

  const [updated] = await db.update(bookingsTable).set({ notes: parsed.data.notes || null }).where(eq(bookingsTable.id, id)).returning();
  res.json(mapBooking(updated));
});

// ── Add meeting link ──────────────────────────────────────────────────────────
router.patch("/bookings/:id/meeting-link", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const Body = z.object({ meetingLink: z.string().url().or(z.literal("")) });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }

  const [updated] = await db.update(bookingsTable).set({ meetingLink: parsed.data.meetingLink || null }).where(eq(bookingsTable.id, id)).returning();
  res.json(mapBooking(updated));
});

router.delete("/bookings/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }
  await db.delete(bookingHistoryTable).where(eq(bookingHistoryTable.bookingId, id));
  await db.delete(bookingsTable).where(eq(bookingsTable.id, id));
  res.json({ success: true, deletedId: id });
});

router.post("/bookings/:id/suspend", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }
  const [updated] = await db.update(bookingsTable).set({ status: "pending" }).where(eq(bookingsTable.id, id)).returning();
  await logHistory(id, "admin", booking.status, "pending", "تم تعليق الحجز من الأدمن");
  res.json(mapBooking(updated));
});

router.post("/student-packages", async (req, res): Promise<void> => {
  const { studentId, packageId } = req.body;
  if (!studentId || !packageId) {
    res.status(400).json({ error: "studentId and packageId are required" });
    return;
  }

  const packagesRows = await db.select().from(packagesTable).where(eq(packagesTable.id, packageId));
  const pkg = packagesRows[0];
  if (!pkg) {
    res.status(404).json({ error: "Package not found" });
    return;
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + pkg.validityDays);

  const [studentPkg] = await db.insert(studentPackagesTable).values({
    studentId,
    packageId,
    packageName: pkg.name,
    remainingSessions: pkg.sessions,
    totalSessions: pkg.sessions,
    expiresAt,
    isActive: true,
  }).returning();

  res.status(201).json({
    id: studentPkg.id,
    studentId: studentPkg.studentId,
    packageId: studentPkg.packageId,
    packageName: studentPkg.packageName,
    remainingSessions: studentPkg.remainingSessions,
    totalSessions: studentPkg.totalSessions,
    purchasedAt: studentPkg.purchasedAt.toISOString(),
    expiresAt: studentPkg.expiresAt ? studentPkg.expiresAt.toISOString() : null,
    isActive: studentPkg.isActive,
  });
});

export default router;
