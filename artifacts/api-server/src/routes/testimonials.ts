import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { testimonialsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/testimonials", async (req, res): Promise<void> => {
  const { type, visible } = req.query as { type?: string; visible?: string };
  let query = db.select().from(testimonialsTable).orderBy(desc(testimonialsTable.createdAt));
  const rows = await db
    .select()
    .from(testimonialsTable)
    .where(
      visible === "true"
        ? eq(testimonialsTable.isVisible, true)
        : undefined
    )
    .orderBy(desc(testimonialsTable.createdAt));

  const filtered = type && type !== "all" ? rows.filter((r) => r.type === type) : rows;
  res.json({ testimonials: filtered, total: filtered.length });
});

router.post("/testimonials", async (req, res): Promise<void> => {
  const { type, reviewerName, reviewerTitle, content, mediaUrl, rating } = req.body;
  if (!type || !reviewerName || !content) {
    res.status(400).json({ error: "type, reviewerName, content are required" });
    return;
  }
  const [row] = await db
    .insert(testimonialsTable)
    .values({ type, reviewerName, reviewerTitle, content, mediaUrl, rating: rating ?? 5 })
    .returning();
  res.json(row);
});

router.patch("/testimonials/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const { type, reviewerName, reviewerTitle, content, mediaUrl, rating, isVisible } = req.body;
  const [row] = await db
    .update(testimonialsTable)
    .set({ type, reviewerName, reviewerTitle, content, mediaUrl, rating, isVisible })
    .where(eq(testimonialsTable.id, id))
    .returning();
  res.json(row);
});

router.delete("/testimonials/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  await db.delete(testimonialsTable).where(eq(testimonialsTable.id, id));
  res.json({ success: true });
});

export { router as testimonialsRouter };
