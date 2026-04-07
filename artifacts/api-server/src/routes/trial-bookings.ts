import { Router, type IRouter, type Request } from "express";
import { db, tutorsTable, conversationsTable, studentsTable, messagesTable } from "@workspace/db";
import { sql, eq, and } from "drizzle-orm";
import { z } from "zod";
import { tutorAuthMiddleware } from "../middleware/tutorAuth.js";
import { verifyStudentToken } from "../lib/jwt.js";

/** Extract student_id from Authorization header (best-effort, no 401 on failure) */
function optionalStudentId(req: Request): number | null {
  const auth = req.headers.authorization;
  if (!auth) return null;
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : auth;
  try {
    const payload = verifyStudentToken(token);
    return payload?.studentId ?? null;
  } catch { return null; }
}

const router: IRouter = Router();

const GRADES = ["KG1","KG2","G1","G2","G3","G4","G5","G6","G7","G8","G9","G10","G11","G12"] as const;
const BOOKING_TYPES = ["online","in-person"] as const;
const STATUSES = ["pending","contacted","confirmed","assigned","cancelled"] as const;

const SubmitSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(7),
  grade: z.enum(GRADES),
  bookingType: z.enum(BOOKING_TYPES),
  subject: z.string().optional(),
  location: z.string().optional(),
  notes: z.string().optional(),
  preferredAt: z.string().datetime().optional().or(z.literal("")).transform(v => v || null),
});

// ── Public: submit trial booking ──────────────────────────
router.post("/public/trial-booking", async (req, res): Promise<void> => {
  const parsed = SubmitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات غير صحيحة", details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const studentId = optionalStudentId(req);
  const result = await db.execute(sql`
    INSERT INTO trial_bookings (name, phone, grade, booking_type, subject, location, notes, preferred_at, student_id)
    VALUES (${d.name}, ${d.phone}, ${d.grade}, ${d.bookingType}, ${d.subject ?? null}, ${d.location ?? null}, ${d.notes ?? null}, ${d.preferredAt ?? null}, ${studentId ?? null})
    RETURNING id
  `);
  const rows = result.rows ?? result as unknown[];
  const bookingId = (rows[0] as { id: number }).id;
  res.status(201).json({ success: true, bookingId });
});

// ── Admin: list trial bookings (with unread chat count) ───
router.get("/dashboard/trial-bookings", async (req, res): Promise<void> => {
  const { status } = req.query;
  let where = "";
  if (status && STATUSES.includes(status as typeof STATUSES[number])) {
    where = ` WHERE tb.status = '${status}'`;
  }
  const query = `
    SELECT tb.*,
           COALESCE(u.unread_count, 0)::int AS unread_chat_count
    FROM trial_bookings tb
    LEFT JOIN (
      SELECT booking_id, COUNT(*)::int AS unread_count
      FROM trial_chat_messages
      WHERE sender = 'student' AND is_read_by_admin = FALSE
      GROUP BY booking_id
    ) u ON u.booking_id = tb.id
    ${where}
    ORDER BY tb.created_at DESC
  `;
  const result = await db.execute(sql.raw(query));
  res.json(result.rows ?? result);
});

// ── Admin: assign tutor ───────────────────────────────────
router.patch("/dashboard/trial-bookings/:id/assign-tutor", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const Schema = z.object({
    tutorId: z.number().int(),
    tutorName: z.string(),
  });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "بيانات غير صحيحة" }); return; }
  const { tutorId, tutorName } = parsed.data;
  await db.execute(sql.raw(
    `UPDATE trial_bookings SET tutor_id = ${tutorId}, tutor_name = '${tutorName.replace(/'/g,"''")}', status = 'assigned', updated_at = NOW() WHERE id = ${id}`
  ));
  res.json({ success: true });
});

// ── Admin: update status/notes ────────────────────────────
router.patch("/dashboard/trial-bookings/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const UpdateSchema = z.object({
    status: z.enum(STATUSES).optional(),
    notes: z.string().optional(),
  });
  const parsed = UpdateSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "بيانات غير صحيحة" }); return; }
  const d = parsed.data;
  const setClauses: string[] = [];
  if (d.status) setClauses.push(`status = '${d.status}'`);
  if (d.notes !== undefined) setClauses.push(`notes = '${d.notes.replace(/'/g, "''")}'`);
  setClauses.push(`updated_at = NOW()`);
  const result = await db.execute(sql.raw(
    `UPDATE trial_bookings SET ${setClauses.join(", ")} WHERE id = ${id} RETURNING *`
  ));
  const row = (result.rows ?? result as unknown[])[0];
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

// ── Admin: delete ─────────────────────────────────────────
router.delete("/dashboard/trial-bookings/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  await db.execute(sql.raw(`DELETE FROM trial_bookings WHERE id = ${id}`));
  res.sendStatus(204);
});

// ── Admin: save meeting link ──────────────────────────────
router.patch("/dashboard/trial-bookings/:id/meeting-link", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const Schema = z.object({ meetingLink: z.string().url() });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "رابط غير صالح" }); return; }
  await db.execute(sql.raw(
    `UPDATE trial_bookings SET meeting_link = '${parsed.data.meetingLink.replace(/'/g,"''")}', updated_at = NOW() WHERE id = ${id}`
  ));
  res.json({ success: true, meetingLink: parsed.data.meetingLink });
});

// ── Public: check trial booking status by phone ───────────
router.get("/public/trial-status", async (req, res): Promise<void> => {
  const { phone } = req.query;
  if (!phone || typeof phone !== "string") { res.status(400).json({ error: "رقم الجوال مطلوب" }); return; }
  const result = await db.execute(sql.raw(
    `SELECT id, name, grade, booking_type, subject, location, status, tutor_name, meeting_link, preferred_at, scheduled_at, created_at FROM trial_bookings WHERE phone = '${phone.replace(/'/g,"''")}' ORDER BY created_at DESC LIMIT 1`
  ));
  const rows = result.rows ?? result as unknown[];
  if (!rows.length) { res.status(404).json({ error: "لم يتم العثور على حجز بهذا الرقم" }); return; }
  res.json(rows[0]);
});

// ── Admin: get active tutors for assignment ───────────────
router.get("/dashboard/trial-bookings-tutors", async (req, res): Promise<void> => {
  const tutors = await db
    .select({ id: tutorsTable.id, name: tutorsTable.name, subject: tutorsTable.subject, rating: tutorsTable.rating })
    .from(tutorsTable)
    .where(eq(tutorsTable.status, "active"));
  res.json(tutors);
});

// ── Tutor portal: get assigned trial sessions ─────────────
router.get("/tutor/portal/trial-sessions", tutorAuthMiddleware, async (req, res): Promise<void> => {
  const tutorId = req.tutor!.tutorId;
  const result = await db.execute(sql.raw(
    `SELECT * FROM trial_bookings WHERE tutor_id = ${tutorId} ORDER BY created_at DESC`
  ));
  res.json(result.rows ?? result);
});

// ── Tutor portal: accept or reject a trial session ────────
router.patch("/tutor/portal/trial-sessions/:id/respond", tutorAuthMiddleware, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const tutorId = req.tutor!.tutorId;
  const Schema = z.object({
    action: z.enum(["accepted", "rejected", "pending"]),
    note: z.string().optional(),
  });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "بيانات غير صحيحة" }); return; }
  const { action, note } = parsed.data;

  // Verify this session belongs to this tutor
  const checkResult = await db.execute(sql.raw(
    `SELECT id FROM trial_bookings WHERE id = ${id} AND tutor_id = ${tutorId}`
  ));
  const rows = (checkResult.rows ?? checkResult as unknown[]);
  if (!rows.length) { res.status(404).json({ error: "الحصة غير موجودة" }); return; }

  const noteVal = note ? `'${note.replace(/'/g, "''")}'` : "NULL";
  await db.execute(sql.raw(
    `UPDATE trial_bookings SET tutor_status = '${action}', tutor_rejection_note = ${noteVal}, updated_at = NOW() WHERE id = ${id}`
  ));
  res.json({ success: true });
});

// ── Tutor portal: schedule meeting (set link + time) ─────
router.patch("/tutor/portal/trial-sessions/:id/schedule", tutorAuthMiddleware, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const tutorId = req.tutor!.tutorId;
  const Schema = z.object({
    meetingLink: z.string().url(),
    scheduledAt: z.string().optional(),
  });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "بيانات غير صحيحة" }); return; }

  const check = await db.execute(sql.raw(
    `SELECT id FROM trial_bookings WHERE id = ${id} AND tutor_id = ${tutorId}`
  ));
  if (!(check.rows ?? check as unknown[]).length) { res.status(404).json({ error: "الحصة غير موجودة" }); return; }

  const { meetingLink, scheduledAt } = parsed.data;
  const safeLink = meetingLink.replace(/'/g, "''");
  const schedVal = scheduledAt ? `'${scheduledAt}'` : "NULL";
  await db.execute(sql.raw(
    `UPDATE trial_bookings SET meeting_link = '${safeLink}', scheduled_at = ${schedVal}, updated_at = NOW() WHERE id = ${id} AND tutor_id = ${tutorId}`
  ));
  res.json({ success: true });
});

// ── Tutor portal: start conversation with trial student ───
router.post("/tutor/portal/trial-sessions/:id/start-conversation", tutorAuthMiddleware, async (req, res): Promise<void> => {
  const bookingId = parseInt(req.params.id, 10);
  const tutorId = req.tutor!.tutorId;

  // Fetch booking and verify it belongs to this tutor
  const bResult = await db.execute(sql.raw(
    `SELECT id, name, student_id, tutor_id FROM trial_bookings WHERE id = ${bookingId} AND tutor_id = ${tutorId}`
  ));
  const bRows = bResult.rows ?? bResult as unknown[];
  if (!bRows.length) { res.status(404).json({ error: "الحصة غير موجودة" }); return; }
  const booking = bRows[0] as { id: number; name: string; student_id: number | null };

  if (!booking.student_id) {
    res.status(400).json({ error: "الطالب لم يسجل دخوله عند الحجز، لا يمكن فتح محادثة داخلية" });
    return;
  }

  // Get tutor name
  const [tutor] = await db.select({ name: tutorsTable.name }).from(tutorsTable).where(eq(tutorsTable.id, tutorId));
  // Get student name
  const [student] = await db.select({ name: studentsTable.name }).from(studentsTable).where(eq(studentsTable.id, booking.student_id));

  // Check if conversation already exists
  const existingConvs = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.studentId, booking.student_id), eq(conversationsTable.tutorId, tutorId)));

  let convId: number;
  if (existingConvs.length) {
    convId = existingConvs[0].id;
  } else {
    const [conv] = await db.insert(conversationsTable).values({
      studentId: booking.student_id,
      tutorId,
      studentName: student?.name ?? booking.name,
      tutorName: tutor?.name ?? "المدرس",
      unreadCount: 0,
    }).returning();
    convId = conv.id;
  }

  res.json({ conversationId: convId });
});

// ── Admin: get trial bookings by phone ────────────────────
router.get("/dashboard/trial-bookings-by-phone", async (req, res): Promise<void> => {
  const { phone } = req.query;
  if (!phone || typeof phone !== "string") { res.status(400).json({ error: "رقم الجوال مطلوب" }); return; }
  const result = await db.execute(sql.raw(
    `SELECT * FROM trial_bookings WHERE phone = '${phone.replace(/'/g, "''")}' ORDER BY created_at DESC`
  ));
  res.json(result.rows ?? result);
});

// ── Admin: get chat messages for a booking (+ mark as read) 
router.get("/dashboard/trial-bookings/:id/chat", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  // Mark student messages as read
  await db.execute(sql.raw(
    `UPDATE trial_chat_messages SET is_read_by_admin = TRUE WHERE booking_id = ${id} AND sender = 'student'`
  ));
  const result = await db.execute(sql.raw(
    `SELECT * FROM trial_chat_messages WHERE booking_id = ${id} ORDER BY created_at ASC`
  ));
  res.json(result.rows ?? result);
});

/** Ensure admin↔student conversation row exists (tutorId=0 = admin) */
async function ensureAdminConversation(studentId: number, studentName: string): Promise<number> {
  const existing = await db.select({ id: conversationsTable.id })
    .from(conversationsTable)
    .where(and(eq(conversationsTable.studentId, studentId), eq(conversationsTable.tutorId, 0)));
  if (existing.length) return existing[0].id;
  const [conv] = await db.insert(conversationsTable).values({
    studentId,
    tutorId: 0,
    studentName,
    tutorName: "فريق ثقة",
    unreadCount: 0,
  }).returning({ id: conversationsTable.id });
  return conv.id;
}

// ── Admin: send a chat message ────────────────────────────
router.post("/dashboard/trial-bookings/:id/chat", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const Schema = z.object({ message: z.string().min(1).max(2000) });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "رسالة غير صالحة" }); return; }
  const rawMsg = parsed.data.message;
  const msg = rawMsg.replace(/'/g, "''");

  // Write to trial_chat_messages
  const result = await db.execute(sql.raw(
    `INSERT INTO trial_chat_messages (booking_id, sender, message, is_read_by_admin) VALUES (${id}, 'admin', '${msg}', TRUE) RETURNING *`
  ));
  const rows = result.rows ?? result as unknown[];

  // Also write to conversations/messages if student_id exists (so student sees it)
  const bRes = await db.execute(sql.raw(
    `SELECT student_id, name FROM trial_bookings WHERE id = ${id}`
  ));
  const bRows = bRes.rows ?? bRes as unknown[];
  const booking = bRows[0] as { student_id: number | null; name: string } | undefined;
  if (booking?.student_id) {
    const convId = await ensureAdminConversation(booking.student_id, booking.name);
    await db.insert(messagesTable).values({
      conversationId: convId,
      senderId: 0,
      senderType: "admin",
      content: rawMsg,
      isRead: 0,
    });
    // Admin message → increment studentUnreadCount so student sees the badge
    await db.update(conversationsTable).set({
      lastMessage: rawMsg,
      lastMessageAt: new Date(),
      studentUnreadCount: sql`${conversationsTable.studentUnreadCount} + 1`,
    }).where(eq(conversationsTable.id, convId));
  }

  res.json(rows[0]);
});

// ── Public: get chat messages for student (phone-auth) ────
router.get("/public/trial-chat/:bookingId", async (req, res): Promise<void> => {
  const bookingId = parseInt(req.params.bookingId, 10);
  const { phone } = req.query;
  if (!phone || typeof phone !== "string") { res.status(400).json({ error: "رقم الجوال مطلوب" }); return; }
  // Verify phone matches booking
  const check = await db.execute(sql.raw(
    `SELECT id FROM trial_bookings WHERE id = ${bookingId} AND phone = '${phone.replace(/'/g, "''")}'`
  ));
  if (!(check.rows ?? check as unknown[]).length) { res.status(403).json({ error: "غير مصرح" }); return; }
  const result = await db.execute(sql.raw(
    `SELECT * FROM trial_chat_messages WHERE booking_id = ${bookingId} ORDER BY created_at ASC`
  ));
  res.json(result.rows ?? result);
});

// ── Public: send a chat message as student ────────────────
router.post("/public/trial-chat/:bookingId", async (req, res): Promise<void> => {
  const bookingId = parseInt(req.params.bookingId, 10);
  const Schema = z.object({ phone: z.string().min(8), message: z.string().min(1).max(2000) });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "بيانات غير صحيحة" }); return; }
  const { phone, message } = parsed.data;
  const safePhone = phone.replace(/'/g, "''");
  // Verify phone matches booking
  const check = await db.execute(sql.raw(
    `SELECT id, student_id, name FROM trial_bookings WHERE id = ${bookingId} AND phone = '${safePhone}'`
  ));
  const bRows = check.rows ?? check as unknown[];
  if (!bRows.length) { res.status(403).json({ error: "غير مصرح" }); return; }
  const booking = bRows[0] as { id: number; student_id: number | null; name: string };
  const safeMsg = message.replace(/'/g, "''");

  // Write to trial_chat_messages (marks unread for admin)
  const result = await db.execute(sql.raw(
    `INSERT INTO trial_chat_messages (booking_id, sender, message, is_read_by_admin) VALUES (${bookingId}, 'student', '${safeMsg}', FALSE) RETURNING *`
  ));
  const rows = result.rows ?? result as unknown[];

  // Also write to conversations/messages so admin sees it in /messages
  if (booking.student_id) {
    const convId = await ensureAdminConversation(booking.student_id, booking.name);
    await db.insert(messagesTable).values({
      conversationId: convId,
      senderId: booking.student_id,
      senderType: "student",
      content: message,
      isRead: 0,
    });
    // Student message → increment unreadCount (for admin to see) but NOT studentUnreadCount
    await db.update(conversationsTable).set({
      lastMessage: message,
      lastMessageAt: new Date(),
      unreadCount: sql`${conversationsTable.unreadCount} + 1`,
    }).where(eq(conversationsTable.id, convId));
  }

  res.json(rows[0]);
});

export default router;
