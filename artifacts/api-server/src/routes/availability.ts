import { Router, type IRouter } from "express";
import { db, tutorAvailabilityTable, tutorsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { adminAuthMiddleware } from "../middleware/adminAuth.js";

const router: IRouter = Router();

router.get("/tutors/:id/availability", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid tutor id" }); return; }

  const [tutor] = await db.select({ id: tutorsTable.id }).from(tutorsTable).where(eq(tutorsTable.id, id));
  if (!tutor) {
    res.status(404).json({ error: "Tutor not found" });
    return;
  }

  const slots = await db.select().from(tutorAvailabilityTable)
    .where(and(eq(tutorAvailabilityTable.tutorId, id), eq(tutorAvailabilityTable.isActive, true)));

  res.json(slots.map((s) => ({
    id: s.id,
    tutorId: s.tutorId,
    dayOfWeek: s.dayOfWeek,
    startTime: s.startTime,
    endTime: s.endTime,
    isActive: s.isActive,
  })));
});

const AvailabilitySlot = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  isActive: z.boolean().default(true),
});

router.put("/tutors/:id/availability", adminAuthMiddleware, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid tutor id" }); return; }

  const [tutor] = await db.select({ id: tutorsTable.id }).from(tutorsTable).where(eq(tutorsTable.id, id));
  if (!tutor) {
    res.status(404).json({ error: "Tutor not found" });
    return;
  }

  const Body = z.object({ slots: z.array(AvailabilitySlot) });
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await db.delete(tutorAvailabilityTable).where(eq(tutorAvailabilityTable.tutorId, id));

  if (parsed.data.slots.length === 0) {
    res.json([]);
    return;
  }

  const inserted = await db.insert(tutorAvailabilityTable).values(
    parsed.data.slots.map((s) => ({
      tutorId: id,
      dayOfWeek: s.dayOfWeek,
      startTime: s.startTime,
      endTime: s.endTime,
      isActive: s.isActive,
    }))
  ).returning();

  res.json(inserted.map((s) => ({
    id: s.id,
    tutorId: s.tutorId,
    dayOfWeek: s.dayOfWeek,
    startTime: s.startTime,
    endTime: s.endTime,
    isActive: s.isActive,
  })));
});

export default router;
