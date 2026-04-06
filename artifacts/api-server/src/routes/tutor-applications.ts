import { Router, type IRouter } from "express";
import { db, tutorApplicationsTable, tutorApplicationMessagesTable, tutorsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import bcrypt from "bcryptjs";
import { signTutorToken } from "../lib/jwt.js";

const uploadsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `cv_${Date.now()}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

const router: IRouter = Router();

router.post("/public/tutor-application", upload.single("cv"), async (req, res): Promise<void> => {
  try {
    const { name, phone, email, description, password, subject, teachingGrades } = req.body;
    if (!name || !phone || !email || !description || !password) {
      res.status(400).json({ error: "جميع الحقول مطلوبة" });
      return;
    }

    // Check if already applied or already a tutor
    const [existingTutor] = await db.select({ id: tutorsTable.id, status: tutorsTable.status })
      .from(tutorsTable).where(eq(tutorsTable.email, email.trim()));
    if (existingTutor) {
      res.status(409).json({ error: "البريد الإلكتروني مسجل مسبقاً" });
      return;
    }

    const cvUrl = req.file ? `/api/uploads/${req.file.filename}` : null;
    const passwordHash = await bcrypt.hash(password.trim(), 10);
    const subjectVal = subject?.trim() || "عام";

    // Create tutor account immediately with pending status
    const [tutor] = await db.insert(tutorsTable).values({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      subject: subjectVal,
      bio: description.trim(),
      status: "pending",
      passwordHash,
      hourlyRate: "50",
      sessionPrice: "50",
      commissionRate: "20",
      rating: "0",
      totalBookings: 0,
    }).returning();

    // Also save the application for admin review
    await db.insert(tutorApplicationsTable).values({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      description: description.trim(),
      subject: subjectVal,
      teachingGrades: teachingGrades || null,
      cvUrl,
    });

    // Sign token for auto-login
    const token = signTutorToken({ tutorId: tutor.id, email: tutor.email });

    res.json({
      success: true,
      token,
      tutor: {
        id: tutor.id,
        name: tutor.name,
        email: tutor.email,
        phone: tutor.phone ?? null,
        subject: tutor.subject,
        bio: tutor.bio ?? null,
        rating: Number(tutor.rating),
        totalBookings: tutor.totalBookings,
        hourlyRate: Number(tutor.hourlyRate),
        sessionPrice: tutor.sessionPrice ? Number(tutor.sessionPrice) : null,
        status: tutor.status,
        avatarUrl: tutor.avatarUrl ?? null,
        qualifications: tutor.qualifications ?? null,
        experience: tutor.experience ?? null,
        availableOnline: tutor.availableOnline,
        availableInPerson: tutor.availableInPerson,
        commissionRate: Number(tutor.commissionRate),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "حدث خطأ أثناء إرسال الطلب" });
  }
});

router.get("/dashboard/tutor-applications", async (req, res): Promise<void> => {
  try {
    const apps = await db.select().from(tutorApplicationsTable).orderBy(desc(tutorApplicationsTable.createdAt));
    // Sync status from tutors table
    const result = await Promise.all(apps.map(async (a) => {
      const [tutor] = await db.select({ status: tutorsTable.status })
        .from(tutorsTable).where(eq(tutorsTable.email, a.email));
      const rawStatus = tutor ? tutor.status : a.status;
      const mappedStatus = rawStatus === "active" ? "approved" : rawStatus;
      return { ...a, password: undefined, status: mappedStatus as "pending" | "approved" | "rejected" };
    }));
    res.json({ applications: result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/dashboard/tutor-applications/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const [app] = await db.select().from(tutorApplicationsTable).where(eq(tutorApplicationsTable.id, id));
    if (!app) { res.status(404).json({ error: "Not found" }); return; }

    // Get live status from tutors table
    const [tutor] = await db.select({ status: tutorsTable.status })
      .from(tutorsTable).where(eq(tutorsTable.email, app.email));
    const rawStatus = tutor ? tutor.status : app.status;
    const liveStatus = rawStatus === "active" ? "approved" : rawStatus;

    const messages = await db.select().from(tutorApplicationMessagesTable)
      .where(eq(tutorApplicationMessagesTable.applicationId, id))
      .orderBy(tutorApplicationMessagesTable.createdAt);
    res.json({ application: { ...app, password: undefined, status: liveStatus }, messages });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/dashboard/tutor-applications/:id/approve", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const [app] = await db.select().from(tutorApplicationsTable).where(eq(tutorApplicationsTable.id, id));
    if (!app) { res.status(404).json({ error: "Not found" }); return; }

    // Update tutor status to active (tutor account already exists from application)
    const [tutor] = await db.select().from(tutorsTable).where(eq(tutorsTable.email, app.email));
    if (tutor) {
      await db.update(tutorsTable).set({ status: "active" }).where(eq(tutorsTable.id, tutor.id));
    }

    await db.insert(tutorApplicationMessagesTable).values({
      applicationId: id,
      senderRole: "system",
      message: `🎉 تم قبول طلبك! يمكنك الآن الوصول للوحة التحكم الكاملة وبدء استقبال الحجوزات.`,
    });

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/dashboard/tutor-applications/:id/reject", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const { reason } = req.body;
    const [app] = await db.select().from(tutorApplicationsTable).where(eq(tutorApplicationsTable.id, id));
    if (!app) { res.status(404).json({ error: "Not found" }); return; }

    await db.update(tutorApplicationsTable).set({
      status: "rejected",
      adminNotes: reason || null,
    }).where(eq(tutorApplicationsTable.id, id));

    // Also update tutor status to rejected so they can't login
    await db.update(tutorsTable).set({ status: "rejected" }).where(eq(tutorsTable.email, app.email));

    if (reason) {
      await db.insert(tutorApplicationMessagesTable).values({
        applicationId: id,
        senderRole: "system",
        message: `❌ للأسف تم رفض طلبك. السبب: ${reason}`,
      });
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/dashboard/tutor-applications/:id/message", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const { message } = req.body;
    if (!message) { res.status(400).json({ error: "Message required" }); return; }
    await db.insert(tutorApplicationMessagesTable).values({ applicationId: id, senderRole: "admin", message });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/tutor-application/status", async (req, res): Promise<void> => {
  try {
    const email = req.query.email as string;
    if (!email) { res.status(400).json({ error: "Email required" }); return; }

    // Get live status from tutors table (source of truth)
    const [tutor] = await db.select({ status: tutorsTable.status })
      .from(tutorsTable).where(eq(tutorsTable.email, email));

    const [app] = await db.select().from(tutorApplicationsTable)
      .where(eq(tutorApplicationsTable.email, email))
      .orderBy(desc(tutorApplicationsTable.createdAt));

    const messages = app
      ? await db.select().from(tutorApplicationMessagesTable)
          .where(eq(tutorApplicationMessagesTable.applicationId, app.id))
          .orderBy(tutorApplicationMessagesTable.createdAt)
      : [];

    res.json({
      status: tutor ? tutor.status : (app ? app.status : "pending"),
      adminNotes: app?.adminNotes ?? null,
      messages,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
