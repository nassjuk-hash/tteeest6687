import { Router, type IRouter } from "express";
import { db, conversationsTable, messagesTable, tutorsTable, studentsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

router.get("/messages/conversations", async (_req, res): Promise<void> => {
  const rows = await db
    .select({ conv: conversationsTable, tutorAvatarUrl: tutorsTable.avatarUrl, studentAvatarUrl: studentsTable.avatarUrl })
    .from(conversationsTable)
    .leftJoin(tutorsTable, eq(conversationsTable.tutorId, tutorsTable.id))
    .leftJoin(studentsTable, eq(conversationsTable.studentId, studentsTable.id))
    .orderBy(desc(conversationsTable.lastMessageAt));

  res.json(
    rows.map(({ conv: c, tutorAvatarUrl, studentAvatarUrl }) => ({
      id: c.id,
      studentId: c.studentId,
      tutorId: c.tutorId,
      studentName: c.studentName,
      tutorName: c.tutorName,
      lastMessage: c.lastMessage ?? null,
      lastMessageAt: c.lastMessageAt ? c.lastMessageAt.toISOString() : null,
      unreadCount: c.unreadCount,
      tutorAvatarUrl: tutorAvatarUrl ?? null,
      studentAvatarUrl: studentAvatarUrl ?? null,
    }))
  );
});

router.get("/messages/conversations/:id/messages", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid conversation id" }); return; }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, id))
    .orderBy(messagesTable.sentAt);

  // Mark all as read
  await db
    .update(messagesTable)
    .set({ isRead: 1 })
    .where(eq(messagesTable.conversationId, id));

  // Reset unread count
  await db
    .update(conversationsTable)
    .set({ unreadCount: 0 })
    .where(eq(conversationsTable.id, id));

  res.json(
    messages.map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      senderId: m.senderId,
      senderType: m.senderType as "student" | "tutor" | "admin",
      content: m.content,
      sentAt: m.sentAt.toISOString(),
      isRead: m.isRead === 1,
    }))
  );
});

const SendMessageBody = z.object({
  content: z.string().min(1).max(2000),
  senderType: z.enum(["student", "tutor", "admin"]).default("admin"),
});

router.post("/messages/conversations/:id/messages", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid conversation id" }); return; }

  const parse = SendMessageBody.safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: parse.error.message }); return; }

  const { content, senderType } = parse.data;

  // Get conversation
  const [conv] = await db.select().from(conversationsTable).where(eq(conversationsTable.id, id)).limit(1);
  if (!conv) { res.status(404).json({ error: "Conversation not found" }); return; }

  const senderId = senderType === "student" ? conv.studentId : senderType === "tutor" ? conv.tutorId : 0;

  const [msg] = await db
    .insert(messagesTable)
    .values({ conversationId: id, senderId, senderType, content, isRead: 0 })
    .returning();

  // Update conversation last message & unread counters:
  // unreadCount        = admin sees unreads (from student or tutor)
  // studentUnreadCount = student sees unreads (from admin or tutor)
  // tutorUnreadCount   = tutor sees unreads (from admin or student)
  await db
    .update(conversationsTable)
    .set({
      lastMessage: content,
      lastMessageAt: new Date(),
      unreadCount: (senderType === "student" || senderType === "tutor")
        ? sql`${conversationsTable.unreadCount} + 1`
        : conversationsTable.unreadCount,
      studentUnreadCount: (senderType === "admin" || senderType === "tutor")
        ? sql`${conversationsTable.studentUnreadCount} + 1`
        : conversationsTable.studentUnreadCount,
      tutorUnreadCount: (senderType === "admin" || senderType === "student")
        ? sql`${conversationsTable.tutorUnreadCount} + 1`
        : conversationsTable.tutorUnreadCount,
    })
    .where(eq(conversationsTable.id, id));

  res.status(201).json({
    id: msg.id,
    conversationId: msg.conversationId,
    senderId: msg.senderId,
    senderType: msg.senderType,
    content: msg.content,
    sentAt: msg.sentAt.toISOString(),
    isRead: msg.isRead === 1,
  });
});

router.post("/messages/conversations", async (req, res): Promise<void> => {
  const CreateConvBody = z.object({
    studentId: z.number().int(),
    tutorId: z.number().int(),
    studentName: z.string(),
    tutorName: z.string(),
  });

  const parse = CreateConvBody.safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: parse.error.message }); return; }

  const [conv] = await db
    .insert(conversationsTable)
    .values({ ...parse.data, unreadCount: 0 })
    .returning();

  res.status(201).json({
    id: conv.id,
    studentId: conv.studentId,
    tutorId: conv.tutorId,
    studentName: conv.studentName,
    tutorName: conv.tutorName,
    lastMessage: null,
    lastMessageAt: null,
    unreadCount: 0,
  });
});

// Find-or-create: admin opens a direct chat with a tutor or student
// tutorId=0 means "admin/فريق ثقة" (for student-only convs)
// studentId=0 means "admin" (for tutor-only convs)
router.post("/messages/conversations/find-or-create", async (req, res): Promise<void> => {
  const Body = z.discriminatedUnion("type", [
    z.object({ type: z.literal("tutor"), tutorId: z.number().int(), tutorName: z.string() }),
    z.object({ type: z.literal("student"), studentId: z.number().int(), studentName: z.string() }),
  ]);

  const parse = Body.safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: parse.error.message }); return; }

  if (parse.data.type === "tutor") {
    const { tutorId, tutorName } = parse.data;
    const [existing] = await db.select().from(conversationsTable)
      .where(sql`${conversationsTable.tutorId} = ${tutorId} AND ${conversationsTable.studentId} = 0`);
    if (existing) {
      res.json({ id: existing.id, studentId: existing.studentId, tutorId: existing.tutorId, studentName: existing.studentName, tutorName: existing.tutorName, lastMessage: existing.lastMessage ?? null, lastMessageAt: existing.lastMessageAt?.toISOString() ?? null, unreadCount: existing.unreadCount });
      return;
    }
    const [conv] = await db.insert(conversationsTable).values({ tutorId, tutorName, studentId: 0, studentName: "الإدارة", unreadCount: 0 }).returning();
    res.status(201).json({ id: conv.id, studentId: conv.studentId, tutorId: conv.tutorId, studentName: conv.studentName, tutorName: conv.tutorName, lastMessage: null, lastMessageAt: null, unreadCount: 0 });
  } else {
    const { studentId, studentName } = parse.data;
    const [existing] = await db.select().from(conversationsTable)
      .where(sql`${conversationsTable.studentId} = ${studentId} AND ${conversationsTable.tutorId} = 0`);
    if (existing) {
      res.json({ id: existing.id, studentId: existing.studentId, tutorId: existing.tutorId, studentName: existing.studentName, tutorName: existing.tutorName, lastMessage: existing.lastMessage ?? null, lastMessageAt: existing.lastMessageAt?.toISOString() ?? null, unreadCount: existing.unreadCount });
      return;
    }
    const [conv] = await db.insert(conversationsTable).values({ studentId, studentName, tutorId: 0, tutorName: "فريق ثقة", unreadCount: 0 }).returning();
    res.status(201).json({ id: conv.id, studentId: conv.studentId, tutorId: conv.tutorId, studentName: conv.studentName, tutorName: conv.tutorName, lastMessage: null, lastMessageAt: null, unreadCount: 0 });
  }
});

export default router;
