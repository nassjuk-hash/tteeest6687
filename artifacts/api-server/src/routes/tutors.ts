import { Router, type IRouter } from "express";
import { db, tutorsTable, bookingsTable, reviewsTable, transactionsTable } from "@workspace/db";
import { eq, sql, ilike, or, desc, and } from "drizzle-orm";
import {
  ListTutorsQueryParams,
  ListTutorsResponse,
  CreateTutorBody,
  UpdateTutorBody,
  UpdateTutorStatusBody,
  GetTutorEarningsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapTutor(t: typeof tutorsTable.$inferSelect) {
  return {
    id: t.id,
    name: t.name,
    email: t.email,
    phone: t.phone ?? null,
    subject: t.subject,
    bio: t.bio ?? null,
    rating: parseFloat(String(t.rating)),
    totalBookings: t.totalBookings,
    status: t.status as "active" | "pending" | "rejected",
    hourlyRate: parseFloat(String(t.hourlyRate)),
    sessionPrice: t.sessionPrice != null ? parseFloat(String(t.sessionPrice)) : null,
    commissionRate: parseFloat(String(t.commissionRate ?? "20")),
    avatarUrl: t.avatarUrl ?? null,
    createdAt: t.createdAt.toISOString(),
  };
}

router.get("/tutors", async (req, res): Promise<void> => {
  const params = ListTutorsQueryParams.parse(req.query);
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const offset = (page - 1) * limit;

  const conditions: ReturnType<typeof eq>[] = [];
  if (params.status && params.status !== "all") {
    conditions.push(eq(tutorsTable.status, params.status));
  }
  if (params.subject) {
    conditions.push(ilike(tutorsTable.subject, `%${params.subject}%`));
  }
  if (params.search) {
    conditions.push(
      or(
        ilike(tutorsTable.name, `%${params.search}%`),
        ilike(tutorsTable.email, `%${params.search}%`),
        ilike(tutorsTable.subject, `%${params.search}%`),
      )!
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [tutors, [{ count }]] = await Promise.all([
    db.select().from(tutorsTable).where(whereClause).orderBy(desc(tutorsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(tutorsTable).where(whereClause),
  ]);

  res.json(ListTutorsResponse.parse({
    tutors: tutors.map(mapTutor),
    total: count,
    page,
    limit,
  }));
});

router.post("/tutors", async (req, res): Promise<void> => {
  const parsed = CreateTutorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.commissionRate !== undefined && parsed.data.commissionRate !== null) {
    if (parsed.data.commissionRate < 0 || parsed.data.commissionRate > 100) {
      res.status(400).json({ error: "commissionRate must be between 0 and 100" });
      return;
    }
  }

  const [tutor] = await db.insert(tutorsTable).values({
    ...parsed.data,
    status: "pending",
  }).returning();

  res.status(201).json(mapTutor(tutor));
});

router.get("/tutors/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, id));
  if (!tutor) {
    res.status(404).json({ error: "Tutor not found" });
    return;
  }

  const reviews = await db.select().from(reviewsTable).where(eq(reviewsTable.tutorId, id)).orderBy(desc(reviewsTable.createdAt)).limit(10);
  const schedule: { id: number; dayOfWeek: number; startTime: string; endTime: string; isAvailable: boolean }[] = [];

  res.json({
    ...mapTutor(tutor),
    qualifications: tutor.qualifications ?? null,
    experience: tutor.experience ?? null,
    availableOnline: tutor.availableOnline,
    availableInPerson: tutor.availableInPerson,
    schedule,
    reviews: reviews.map((r) => ({
      id: r.id,
      tutorId: r.tutorId,
      studentId: r.studentId,
      tutorName: r.tutorName,
      studentName: r.studentName,
      rating: r.rating,
      comment: r.comment,
      isVisible: r.isVisible,
      createdAt: r.createdAt.toISOString(),
    })),
  });
});

router.put("/tutors/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const parsed = UpdateTutorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.commissionRate !== undefined) {
    if (parsed.data.commissionRate < 0 || parsed.data.commissionRate > 100) {
      res.status(400).json({ error: "commissionRate must be between 0 and 100" });
      return;
    }
  }

  const [tutor] = await db.update(tutorsTable).set(parsed.data).where(eq(tutorsTable.id, id)).returning();
  if (!tutor) {
    res.status(404).json({ error: "Tutor not found" });
    return;
  }

  res.json(mapTutor(tutor));
});

router.delete("/tutors/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [tutor] = await db.delete(tutorsTable).where(eq(tutorsTable.id, id)).returning();
  if (!tutor) {
    res.status(404).json({ error: "Tutor not found" });
    return;
  }

  res.sendStatus(204);
});

router.patch("/tutors/:id/status", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const parsed = UpdateTutorStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [tutor] = await db.update(tutorsTable).set({ status: parsed.data.status }).where(eq(tutorsTable.id, id)).returning();
  if (!tutor) {
    res.status(404).json({ error: "Tutor not found" });
    return;
  }

  res.json(mapTutor(tutor));
});

router.get("/tutors/:id/earnings", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [tutor] = await db.select({ commissionRate: tutorsTable.commissionRate }).from(tutorsTable).where(eq(tutorsTable.id, id));
  if (!tutor) {
    res.status(404).json({ error: "Tutor not found" });
    return;
  }

  const commissionRate = parseFloat(String(tutor.commissionRate ?? "20"));
  const tutorShareFactor = (100 - commissionRate) / 100;

  const thisMonth = new Date();
  thisMonth.setDate(1);
  thisMonth.setHours(0, 0, 0, 0);

  const [totalRow] = await db
    .select({ sum: sql<string>`coalesce(sum(amount), 0)` })
    .from(transactionsTable)
    .where(sql`related_entity_id = ${id} AND related_entity_type = 'tutor' AND type = 'payment'`);

  const [monthRow] = await db
    .select({ sum: sql<string>`coalesce(sum(amount), 0)` })
    .from(transactionsTable)
    .where(sql`related_entity_id = ${id} AND related_entity_type = 'tutor' AND type = 'payment' AND created_at >= ${thisMonth.toISOString()}`);

  res.json(GetTutorEarningsResponse.parse({
    total: parseFloat(totalRow.sum || "0") * tutorShareFactor,
    thisMonth: parseFloat(monthRow.sum || "0") * tutorShareFactor,
    pendingWithdrawal: 0,
    lastPayout: null,
  }));
});

export default router;
