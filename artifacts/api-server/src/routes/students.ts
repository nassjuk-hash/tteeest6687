import { Router, type IRouter } from "express";
import { db, studentsTable, bookingsTable } from "@workspace/db";
import { eq, sql, ilike, or, desc, and } from "drizzle-orm";
import {
  ListStudentsQueryParams,
  ListStudentsResponse,
  CreateStudentBody,
  UpdateStudentStatusBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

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

router.get("/students", async (req, res): Promise<void> => {
  const params = ListStudentsQueryParams.parse(req.query);
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const offset = (page - 1) * limit;

  const conditions: ReturnType<typeof eq>[] = [];
  if (params.status && params.status !== "all") {
    conditions.push(eq(studentsTable.status, params.status));
  }
  if (params.search) {
    conditions.push(
      or(
        ilike(studentsTable.name, `%${params.search}%`),
        ilike(studentsTable.email, `%${params.search}%`),
      )!
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [students, [{ count }]] = await Promise.all([
    db.select().from(studentsTable).where(whereClause).orderBy(desc(studentsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(studentsTable).where(whereClause),
  ]);

  res.json(ListStudentsResponse.parse({
    students: students.map(mapStudent),
    total: count,
    page,
    limit,
  }));
});

router.post("/students", async (req, res): Promise<void> => {
  const parsed = CreateStudentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db.insert(studentsTable).values(parsed.data).returning();
  res.status(201).json(mapStudent(student));
});

router.get("/students/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, id));
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  // Compute totalPaid dynamically from non-cancelled/rejected bookings
  const [paidRow] = await db
    .select({ total: sql<string>`COALESCE(SUM(price), 0)` })
    .from(bookingsTable)
    .where(
      and(
        eq(bookingsTable.studentId, id),
        sql`${bookingsTable.status} NOT IN ('cancelled', 'rejected')`
      )
    );
  const realTotalPaid = parseFloat(paidRow?.total ?? "0");

  // Keep the DB column in sync
  if (realTotalPaid !== parseFloat(String(student.totalPaid))) {
    await db.update(studentsTable).set({ totalPaid: realTotalPaid.toString() }).where(eq(studentsTable.id, id));
  }

  const recentBookings = await db.select().from(bookingsTable).where(eq(bookingsTable.studentId, id)).orderBy(desc(bookingsTable.createdAt)).limit(5);

  res.json({
    ...mapStudent(student),
    totalPaid: realTotalPaid,
    recentBookings: recentBookings.map((b) => ({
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
      recurrenceType: b.recurrenceType as "none" | "weekly" | "monthly",
      recurrenceCount: b.recurrenceCount ?? null,
      parentBookingId: b.parentBookingId ?? null,
      requestedAt: b.requestedAt?.toISOString() ?? null,
      cancellationReason: b.cancellationReason ?? null,
      refundStatus: b.refundStatus as "none" | "full" | "partial",
      refundAmount: b.refundAmount != null ? parseFloat(String(b.refundAmount)) : null,
      studentPackageId: b.studentPackageId ?? null,
      createdAt: b.createdAt.toISOString(),
    })),
  });
});

router.patch("/students/:id/status", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const parsed = UpdateStudentStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db.update(studentsTable).set({ status: parsed.data.status }).where(eq(studentsTable.id, id)).returning();
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  res.json(mapStudent(student));
});

export default router;
