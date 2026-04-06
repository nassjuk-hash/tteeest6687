import { Router, type IRouter } from "express";
import { db, tutorsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { signTutorToken } from "../lib/jwt.js";
import { tutorAuthMiddleware } from "../middleware/tutorAuth.js";

const router: IRouter = Router();

const LoginBody = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const SetPasswordBody = z.object({
  password: z.string().min(6),
});

function mapTutor(t: typeof tutorsTable.$inferSelect) {
  return {
    id: t.id,
    name: t.name,
    email: t.email,
    phone: t.phone ?? null,
    subject: t.subject,
    bio: t.bio ?? null,
    rating: Number(t.rating),
    totalBookings: t.totalBookings,
    hourlyRate: Number(t.hourlyRate),
    sessionPrice: t.sessionPrice ? Number(t.sessionPrice) : null,
    status: t.status,
    avatarUrl: t.avatarUrl ?? null,
    qualifications: t.qualifications ?? null,
    experience: t.experience ?? null,
    availableOnline: t.availableOnline,
    availableInPerson: t.availableInPerson,
    commissionRate: Number(t.commissionRate),
    createdAt: t.createdAt.toISOString(),
  };
}

router.post("/tutor/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات غير صحيحة" });
    return;
  }

  const { email, password } = parsed.data;
  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.email, email));

  if (!tutor) {
    res.status(401).json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" });
    return;
  }

  if (!tutor.passwordHash) {
    res.status(401).json({ error: "لم يتم تعيين كلمة مرور لهذا الحساب. تواصل مع الإدارة." });
    return;
  }

  const valid = await bcrypt.compare(password, tutor.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" });
    return;
  }

  if (tutor.status === "banned") {
    res.status(403).json({ error: "تم تعليق حسابك. تواصل مع الإدارة." });
    return;
  }

  const token = signTutorToken({ tutorId: tutor.id, email: tutor.email });
  res.json({ token, tutor: mapTutor(tutor) });
});

router.get("/tutor/me", tutorAuthMiddleware, async (req, res): Promise<void> => {
  const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.id, req.tutor!.tutorId));
  if (!tutor) { res.status(404).json({ error: "Not found" }); return; }
  res.json(mapTutor(tutor));
});

router.patch("/tutor/me", tutorAuthMiddleware, async (req, res): Promise<void> => {
  const UpdateBody = z.object({
    name: z.string().min(2).optional(),
    phone: z.string().optional(),
    bio: z.string().optional(),
    qualifications: z.string().optional(),
    experience: z.number().optional(),
    hourlyRate: z.number().optional(),
    sessionPrice: z.number().optional(),
    availableOnline: z.boolean().optional(),
    availableInPerson: z.boolean().optional(),
  });
  const parsed = UpdateBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "بيانات غير صحيحة" }); return; }

  const [tutor] = await db.update(tutorsTable)
    .set(parsed.data)
    .where(eq(tutorsTable.id, req.tutor!.tutorId))
    .returning();
  res.json(mapTutor(tutor));
});

router.post("/tutor/me/password", tutorAuthMiddleware, async (req, res): Promise<void> => {
  const parsed = SetPasswordBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "كلمة المرور يجب أن تكون 6 أحرف على الأقل" }); return; }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await db.update(tutorsTable).set({ passwordHash }).where(eq(tutorsTable.id, req.tutor!.tutorId));
  res.json({ success: true });
});

export default router;
