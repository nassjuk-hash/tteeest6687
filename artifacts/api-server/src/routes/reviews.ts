import { Router, type IRouter } from "express";
import { db, reviewsTable, studentsTable, tutorsTable } from "@workspace/db";
import { eq, sql, desc, and } from "drizzle-orm";
import {
  ListReviewsQueryParams,
  ListReviewsResponse,
  ToggleReviewVisibilityBody,
  CreateReviewBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapReview(r: typeof reviewsTable.$inferSelect) {
  return {
    id: r.id,
    tutorId: r.tutorId,
    studentId: r.studentId,
    tutorName: r.tutorName,
    studentName: r.studentName,
    rating: r.rating,
    comment: r.comment,
    isVisible: r.isVisible,
    createdAt: r.createdAt.toISOString(),
  };
}

router.get("/reviews", async (req, res): Promise<void> => {
  const params = ListReviewsQueryParams.parse(req.query);
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const offset = (page - 1) * limit;

  const conditions: ReturnType<typeof eq>[] = [];
  if (params.tutorId) {
    conditions.push(eq(reviewsTable.tutorId, params.tutorId));
  }
  if (params.status && params.status !== "all") {
    conditions.push(eq(reviewsTable.isVisible, params.status === "visible"));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [reviews, [{ count }]] = await Promise.all([
    db.select().from(reviewsTable).where(whereClause).orderBy(desc(reviewsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(reviewsTable).where(whereClause),
  ]);

  res.json(ListReviewsResponse.parse({
    reviews: reviews.map(mapReview),
    total: count,
    page,
    limit,
  }));
});

router.post("/reviews", async (req, res): Promise<void> => {
  const parsed = CreateReviewBody.safeParse(req.body);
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

  const [review] = await db.insert(reviewsTable).values({
    tutorId: parsed.data.tutorId,
    studentId: parsed.data.studentId,
    tutorName: tutor.name,
    studentName: student.name,
    rating: parsed.data.rating,
    comment: parsed.data.comment ?? "",
    isVisible: true,
  }).returning();

  const allReviews = await db.select().from(reviewsTable).where(eq(reviewsTable.tutorId, parsed.data.tutorId));
  const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
  await db.update(tutorsTable).set({ rating: avgRating }).where(eq(tutorsTable.id, parsed.data.tutorId));

  res.status(201).json(mapReview(review));
});

router.delete("/reviews/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [review] = await db.delete(reviewsTable).where(eq(reviewsTable.id, id)).returning();
  if (!review) {
    res.status(404).json({ error: "Review not found" });
    return;
  }

  res.sendStatus(204);
});

router.patch("/reviews/:id/visibility", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const parsed = ToggleReviewVisibilityBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const isVisible = parsed.data.status === "visible";

  const [review] = await db.update(reviewsTable).set({ isVisible }).where(eq(reviewsTable.id, id)).returning();
  if (!review) {
    res.status(404).json({ error: "Review not found" });
    return;
  }

  res.json(mapReview(review));
});

export default router;
