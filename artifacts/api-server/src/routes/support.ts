import { Router, type IRouter } from "express";
import { db, supportTicketsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import OpenAI from "openai";
import { verifyAdminToken } from "../lib/jwt.js";

const router: IRouter = Router();

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || "dummy",
});

const SYSTEM_PROMPT = `أنت مساعد دعم ذكي لمنصة "مستر جاهز" — منصة دروس خصوصية كويتية متخصصة.

معلومات المنصة:
- منصة تعليمية كويتية تربط الطلاب بمدرسين خصوصيين متميزين
- تدعم جميع المراحل الدراسية والمواد
- العملة: دينار كويتي (د.ك)
- طرق الدفس: بطاقة ائتمانية، K-Net، KNET
- يمكن حجز حصة تجريبية مجانية
- ساعات الدعم: 8 صباحًا - 10 مساءً (بتوقيت الكويت)

مهامك:
1. الرد على أسئلة الطلاب وأولياء الأمور حول المنصة
2. مساعدة في مشاكل الحجز والدفع
3. الإجابة عن استفسارات المدرسين
4. إذا لم تستطع حل المشكلة، اقترح للمستخدم إنشاء تذكرة دعم للتواصل مع الفريق البشري

قواعد:
- تكلم دائمًا بالعربية الكويتية بشكل ودود ومهني
- إذا سأل عن شيء غير مرتبط بالمنصة، أعده بلطف للموضوع
- إذا كانت المشكلة تقنية أو تحتاج تدخل بشري، اقترح إنشاء تذكرة
- ردودك مختصرة وواضحة`;

const ChatMessageSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string(),
  })),
});

router.post("/support/chat", async (req, res): Promise<void> => {
  const parsed = ChatMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات غير صحيحة" });
    return;
  }

  const { messages } = parsed.data;

  try {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    const chatMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: SYSTEM_PROMPT },
      ...messages.map(m => ({ role: m.role as "user" | "assistant", content: m.content })),
    ];

    const stream = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 1024,
      messages: chatMessages,
      stream: true,
    });

    let fullResponse = "";
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    const shouldCreateTicket = fullResponse.includes("تذكرة") || 
      fullResponse.includes("فريق") || 
      fullResponse.includes("تواصل") ||
      messages.length >= 6;

    res.write(`data: ${JSON.stringify({ done: true, suggestTicket: shouldCreateTicket })}\n\n`);
    res.end();
  } catch (err) {
    console.error("Support chat error:", err);
    res.write(`data: ${JSON.stringify({ error: "حدث خطأ، يرجى المحاولة مرة أخرى" })}\n\n`);
    res.end();
  }
});

const CreateTicketSchema = z.object({
  name: z.string().min(2),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  subject: z.string().min(3),
  description: z.string().min(10),
  chatHistory: z.string().optional(),
});

router.post("/support/tickets", async (req, res): Promise<void> => {
  const parsed = CreateTicketSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات التذكرة غير مكتملة" });
    return;
  }

  try {
    const [ticket] = await db.insert(supportTicketsTable).values({
      ...parsed.data,
      status: "open",
      priority: "normal",
    }).returning();

    res.status(201).json({ ticket, message: "تم إنشاء التذكرة بنجاح" });
  } catch (err) {
    console.error("Create ticket error:", err);
    res.status(500).json({ error: "فشل إنشاء التذكرة" });
  }
});

function requireAdmin(req: any, res: any, next: any) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) { res.status(401).json({ error: "غير مصرح" }); return; }
  try {
    verifyAdminToken(auth.slice(7));
    next();
  } catch {
    res.status(401).json({ error: "رمز غير صالح" });
  }
}

router.get("/support/tickets", requireAdmin, async (req, res): Promise<void> => {
  try {
    const tickets = await db.select().from(supportTicketsTable).orderBy(desc(supportTicketsTable.createdAt));
    res.json({ tickets });
  } catch (err) {
    console.error("Get tickets error:", err);
    res.status(500).json({ error: "فشل جلب التذاكر" });
  }
});

const UpdateTicketSchema = z.object({
  status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
  adminNotes: z.string().optional(),
});

router.patch("/support/tickets/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "معرف غير صحيح" });
    return;
  }

  const parsed = UpdateTicketSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات غير صحيحة" });
    return;
  }

  try {
    const updateData: any = { ...parsed.data, updatedAt: new Date() };
    if (parsed.data.status === "resolved" || parsed.data.status === "closed") {
      updateData.resolvedAt = new Date();
    }

    const [ticket] = await db.update(supportTicketsTable)
      .set(updateData)
      .where(eq(supportTicketsTable.id, id))
      .returning();

    if (!ticket) {
      res.status(404).json({ error: "التذكرة غير موجودة" });
      return;
    }

    res.json({ ticket });
  } catch (err) {
    console.error("Update ticket error:", err);
    res.status(500).json({ error: "فشل تحديث التذكرة" });
  }
});

router.delete("/support/tickets/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "معرف غير صحيح" });
    return;
  }

  try {
    await db.delete(supportTicketsTable).where(eq(supportTicketsTable.id, id));
    res.json({ message: "تم حذف التذكرة" });
  } catch (err) {
    console.error("Delete ticket error:", err);
    res.status(500).json({ error: "فشل حذف التذكرة" });
  }
});

export default router;
