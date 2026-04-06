import { Router, Request, Response, NextFunction, type IRouter } from "express";
import { db, transactionsTable, withdrawalsTable, paymentsTable, bookingsTable, studentsTable, tutorsTable } from "@workspace/db";
import { eq, sql, desc, and, gte, lte } from "drizzle-orm";
import { verifyAdminToken } from "../lib/jwt.js";
import {
  GetFinanceSummaryResponse,
  ListTransactionsQueryParams,
  ListTransactionsResponse,
  UpdateWithdrawalStatusBody,
} from "@workspace/api-zod";
import { z } from "zod/v4";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) { res.status(401).json({ error: "غير مخوّل" }); return; }
  try {
    verifyAdminToken(auth.slice(7));
    next();
  } catch {
    res.status(401).json({ error: "رمز غير صالح" });
  }
}

const uploadDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../uploads");

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `receipt_${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    cb(null, allowed.includes(file.mimetype));
  },
});

const GetCommissionSettingsResponse = z.object({ commissionRate: z.number() });
const UpdateCommissionSettingsBody = z.object({ commissionRate: z.number().min(0).max(100) });

const router: IRouter = Router();

let commissionRate = 0.20;

router.get("/finance/summary", async (_req, res): Promise<void> => {
  const thisMonth = new Date();
  thisMonth.setDate(1);
  thisMonth.setHours(0, 0, 0, 0);

  const lastMonth = new Date(thisMonth);
  lastMonth.setMonth(lastMonth.getMonth() - 1);

  const [totalPayments] = await db.select({ sum: sql<string>`coalesce(sum(amount), 0)` }).from(transactionsTable).where(eq(transactionsTable.type, "payment"));
  const [thisMonthPayments] = await db.select({ sum: sql<string>`coalesce(sum(amount), 0)` }).from(transactionsTable).where(sql`type = 'payment' AND created_at >= ${thisMonth.toISOString()}`);
  const [lastMonthPayments] = await db.select({ sum: sql<string>`coalesce(sum(amount), 0)` }).from(transactionsTable).where(sql`type = 'payment' AND created_at >= ${lastMonth.toISOString()} AND created_at < ${thisMonth.toISOString()}`);
  const [totalCount] = await db.select({ count: sql<number>`count(*)::int` }).from(transactionsTable);
  const [pendingWithdrawals] = await db.select({ sum: sql<string>`coalesce(sum(amount), 0)` }).from(withdrawalsTable).where(eq(withdrawalsTable.status, "pending"));

  const totalRevenue = parseFloat(totalPayments.sum || "0");

  res.json(GetFinanceSummaryResponse.parse({
    platformRevenue: totalRevenue * commissionRate,
    tutorEarnings: totalRevenue * (1 - commissionRate),
    commissionRate: commissionRate * 100,
    pendingWithdrawals: parseFloat(pendingWithdrawals.sum || "0"),
    totalTransactions: totalCount.count,
    thisMonthRevenue: parseFloat(thisMonthPayments.sum || "0"),
    lastMonthRevenue: parseFloat(lastMonthPayments.sum || "0"),
  }));
});

router.get("/finance/commission", async (_req, res): Promise<void> => {
  res.json(GetCommissionSettingsResponse.parse({ commissionRate: commissionRate * 100 }));
});

router.patch("/finance/commission", async (req, res): Promise<void> => {
  const parsed = UpdateCommissionSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  commissionRate = parsed.data.commissionRate / 100;
  res.json(GetCommissionSettingsResponse.parse({ commissionRate: parsed.data.commissionRate }));
});

router.get("/finance/transactions", async (req, res): Promise<void> => {
  const params = ListTransactionsQueryParams.parse(req.query);
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const offset = (page - 1) * limit;

  const conditions: ReturnType<typeof eq>[] = [];
  if (params.type) {
    conditions.push(eq(transactionsTable.type, params.type));
  }
  if (params.dateFrom) {
    conditions.push(gte(transactionsTable.createdAt, new Date(params.dateFrom)));
  }
  if (params.dateTo) {
    const toDate = new Date(params.dateTo);
    toDate.setHours(23, 59, 59, 999);
    conditions.push(lte(transactionsTable.createdAt, toDate));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [transactions, [{ count }]] = await Promise.all([
    db.select().from(transactionsTable).where(whereClause).orderBy(desc(transactionsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(transactionsTable).where(whereClause),
  ]);

  res.json(ListTransactionsResponse.parse({
    transactions: transactions.map((t) => ({
      id: t.id,
      type: t.type as "payment" | "withdrawal" | "refund" | "commission",
      amount: parseFloat(String(t.amount)),
      description: t.description,
      relatedEntityId: t.relatedEntityId ?? null,
      relatedEntityType: t.relatedEntityType ?? null,
      createdAt: t.createdAt.toISOString(),
    })),
    total: count,
    page,
    limit,
  }));
});

router.get("/finance/transactions/export", async (req, res): Promise<void> => {
  const params = ListTransactionsQueryParams.parse({ ...req.query, limit: 10000, page: 1 });

  const conditions: ReturnType<typeof eq>[] = [];
  if (params.type) {
    conditions.push(eq(transactionsTable.type, params.type));
  }
  if (params.dateFrom) {
    conditions.push(gte(transactionsTable.createdAt, new Date(params.dateFrom)));
  }
  if (params.dateTo) {
    const toDate = new Date(params.dateTo);
    toDate.setHours(23, 59, 59, 999);
    conditions.push(lte(transactionsTable.createdAt, toDate));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const transactions = await db.select().from(transactionsTable).where(whereClause).orderBy(desc(transactionsTable.createdAt)).limit(10000);

  const typeLabels: Record<string, string> = {
    payment: "دفع",
    withdrawal: "سحب",
    refund: "استرداد",
    commission: "عمولة",
  };

  const rows = [
    ["المعرف", "النوع", "المبلغ", "الوصف", "التاريخ"],
    ...transactions.map((t) => [
      String(t.id),
      typeLabels[t.type] || t.type,
      parseFloat(String(t.amount)).toFixed(2),
      t.description,
      t.createdAt.toISOString(),
    ]),
  ];

  const csvContent = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="transactions_${new Date().toISOString().split("T")[0]}.csv"`);
  res.send("\uFEFF" + csvContent);
});

const serializeWithdrawal = (w: typeof withdrawalsTable.$inferSelect) => ({
  id: w.id,
  tutorId: w.tutorId,
  tutorName: w.tutorName,
  amount: parseFloat(String(w.amount)),
  status: w.status as "pending" | "approved" | "rejected",
  transferMethod: w.transferMethod ?? null,
  transferDetails: w.transferDetails ? (() => { try { return JSON.parse(w.transferDetails!); } catch { return w.transferDetails; } })() : null,
  requestedAt: w.requestedAt.toISOString(),
  processedAt: w.processedAt ? w.processedAt.toISOString() : null,
  rejectionNote: w.rejectionNote ?? null,
  reviewedBy: w.reviewedBy ?? null,
  receiptUrl: w.receiptUrl ?? null,
});

router.get("/finance/withdrawals", async (_req, res): Promise<void> => {
  const withdrawals = await db.select().from(withdrawalsTable).orderBy(desc(withdrawalsTable.requestedAt));
  res.json(withdrawals.map(serializeWithdrawal));
});

router.post("/finance/withdrawals/:id/receipt", upload.single("receipt"), async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (!req.file) { res.status(400).json({ error: "لم يتم رفع أي ملف" }); return; }

  const receiptUrl = `/api/uploads/${req.file.filename}`;
  const [withdrawal] = await db.update(withdrawalsTable)
    .set({ receiptUrl })
    .where(eq(withdrawalsTable.id, id))
    .returning();

  if (!withdrawal) { res.status(404).json({ error: "الطلب غير موجود" }); return; }
  res.json(serializeWithdrawal(withdrawal));
});

router.delete("/finance/withdrawals/:id/receipt", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [w] = await db.select().from(withdrawalsTable).where(eq(withdrawalsTable.id, id));
  if (!w) { res.status(404).json({ error: "الطلب غير موجود" }); return; }

  if (w.receiptUrl) {
    const { unlink } = await import("fs/promises");
    const filePath = path.join(uploadDir, path.basename(w.receiptUrl));
    try { await unlink(filePath); } catch {}
  }
  const [updated] = await db.update(withdrawalsTable).set({ receiptUrl: null }).where(eq(withdrawalsTable.id, id)).returning();
  res.json(serializeWithdrawal(updated));
});

router.patch("/finance/withdrawals/:id/status", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const parsed = UpdateWithdrawalStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {
    status: parsed.data.status,
    processedAt: new Date(),
  };

  if (parsed.data.status === "rejected" && parsed.data.rejectionNote) {
    updateData.rejectionNote = parsed.data.rejectionNote;
  }
  if (parsed.data.reviewedBy) {
    updateData.reviewedBy = parsed.data.reviewedBy;
  }

  const [withdrawal] = await db.update(withdrawalsTable).set(updateData).where(eq(withdrawalsTable.id, id)).returning();

  if (!withdrawal) {
    res.status(404).json({ error: "Withdrawal not found" });
    return;
  }

  res.json({
    id: withdrawal.id,
    tutorId: withdrawal.tutorId,
    tutorName: withdrawal.tutorName,
    amount: parseFloat(String(withdrawal.amount)),
    status: withdrawal.status as "pending" | "approved" | "rejected",
    requestedAt: withdrawal.requestedAt.toISOString(),
    processedAt: withdrawal.processedAt ? withdrawal.processedAt.toISOString() : null,
    rejectionNote: withdrawal.rejectionNote ?? null,
    reviewedBy: withdrawal.reviewedBy ?? null,
  });
});

/* ── Admin: Tutor Earnings Summary ── */

router.get("/finance/tutor-earnings", async (_req, res): Promise<void> => {
  try {
    const rows = await db
      .select({
        tutorId: tutorsTable.id,
        tutorName: tutorsTable.name,
        subject: tutorsTable.subject,
        completedSessions: sql<number>`count(case when ${bookingsTable.status} = 'completed' then 1 end)::int`,
        confirmedSessions: sql<number>`count(case when ${bookingsTable.status} = 'confirmed' then 1 end)::int`,
        totalEarned: sql<string>`coalesce(sum(case when ${paymentsTable.status} = 'completed' then ${paymentsTable.amount}::numeric else 0 end), 0)::text`,
        pendingAmount: sql<string>`coalesce(sum(case when ${paymentsTable.status} = 'pending' then ${paymentsTable.amount}::numeric else 0 end), 0)::text`,
        totalBookings: sql<number>`count(${bookingsTable.id})::int`,
      })
      .from(tutorsTable)
      .leftJoin(bookingsTable, eq(bookingsTable.tutorId, tutorsTable.id))
      .leftJoin(paymentsTable, eq(paymentsTable.bookingId, bookingsTable.id))
      .groupBy(tutorsTable.id, tutorsTable.name, tutorsTable.subject)
      .orderBy(sql`coalesce(sum(case when ${paymentsTable.status} = 'completed' then ${paymentsTable.amount}::numeric else 0 end), 0) desc`);

    const pendingWithdrawalsRows = await db
      .select({
        tutorId: withdrawalsTable.tutorId,
        pending: sql<string>`coalesce(sum(case when ${withdrawalsTable.status} = 'pending' then ${withdrawalsTable.amount}::numeric else 0 end), 0)::text`,
        approved: sql<string>`coalesce(sum(case when ${withdrawalsTable.status} = 'approved' then ${withdrawalsTable.amount}::numeric else 0 end), 0)::text`,
      })
      .from(withdrawalsTable)
      .groupBy(withdrawalsTable.tutorId);

    const withdrawalMap = new Map(pendingWithdrawalsRows.map(r => [r.tutorId, r]));

    const result = rows.map(r => ({
      ...r,
      pendingWithdrawal: withdrawalMap.get(r.tutorId)?.pending ?? "0",
      approvedWithdrawal: withdrawalMap.get(r.tutorId)?.approved ?? "0",
    }));

    res.json(result);
  } catch (err) {
    console.error("Tutor earnings error:", err);
    res.status(500).json({ error: "فشل جلب أرباح المدرسين" });
  }
});

/* ── Admin: Wamid Transfer Payments ── */

router.get("/finance/wamid-payments", requireAdmin, async (_req, res): Promise<void> => {
  try {
    const rows = await db
      .select({
        id: paymentsTable.id,
        bookingId: paymentsTable.bookingId,
        amount: paymentsTable.amount,
        status: paymentsTable.status,
        receiptUrl: paymentsTable.receiptUrl,
        receiptStatus: paymentsTable.receiptStatus,
        createdAt: paymentsTable.createdAt,
        studentName: bookingsTable.studentName,
        tutorName: bookingsTable.tutorName,
      })
      .from(paymentsTable)
      .innerJoin(bookingsTable, eq(bookingsTable.id, paymentsTable.bookingId))
      .where(eq((paymentsTable as any).paymentMethod, "wamid"))
      .orderBy(desc(paymentsTable.createdAt));
    res.json(rows);
  } catch (err) {
    console.error("Get wamid payments error:", err);
    res.status(500).json({ error: "فشل جلب المدفوعات" });
  }
});

router.patch("/finance/wamid-payments/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "معرف غير صحيح" }); return; }

  const parsed = z.object({
    action: z.enum(["approved", "rejected"]),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "بيانات غير صحيحة" }); return; }

  try {
    const { action } = parsed.data;
    const newReceiptStatus = action === "approved" ? "approved" : "rejected";
    const newPaymentStatus = action === "approved" ? "completed" : "rejected";
    const newBookingStatus = action === "approved" ? "confirmed" : "cancelled";

    const [payment] = await db.update(paymentsTable)
      .set({ receiptStatus: newReceiptStatus, status: newPaymentStatus } as any)
      .where(eq(paymentsTable.id, id))
      .returning();

    if (!payment) { res.status(404).json({ error: "الدفعة غير موجودة" }); return; }

    await db.update(bookingsTable)
      .set({ status: newBookingStatus })
      .where(eq(bookingsTable.id, payment.bookingId));

    res.json({ message: action === "approved" ? "تمت الموافقة على التحويل" : "تم رفض التحويل" });
  } catch (err) {
    console.error("Review wamid payment error:", err);
    res.status(500).json({ error: "فشل المراجعة" });
  }
});

router.patch("/finance/wamid-payments/:id/review", requireAdmin, async (req, res): Promise<void> => {
  res.redirect(307, `/api/finance/wamid-payments/${req.params.id}`);
});

export default router;
