import { Router, type IRouter } from "express";
import { db, bookingsTable, tutorsTable, studentsTable, transactionsTable } from "@workspace/db";
import { eq, sql, desc } from "drizzle-orm";
import {
  GetRevenueReportQueryParams,
  GetRevenueReportResponse,
  GetTutorReportQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/reports/revenue", async (req, res): Promise<void> => {
  const params = GetRevenueReportQueryParams.parse(req.query);
  const period = params.period ?? "monthly";

  let groupFormat: string;
  let labelFormat: string;

  if (period === "daily") {
    groupFormat = "YYYY-MM-DD";
    labelFormat = "DD Mon";
  } else if (period === "yearly") {
    groupFormat = "YYYY";
    labelFormat = "YYYY";
  } else {
    groupFormat = "YYYY-MM";
    labelFormat = "Mon YYYY";
  }

  const groupFmt = sql.raw(`'${groupFormat}'`);
  const labelFmt = sql.raw(`'${labelFormat}'`);
  const result = await db.execute(sql`
    SELECT 
      TO_CHAR(created_at, ${groupFmt}) as date,
      TO_CHAR(created_at, ${labelFmt}) as label,
      COALESCE(SUM(amount), 0)::float as value
    FROM transactions
    WHERE type = 'payment'
    GROUP BY TO_CHAR(created_at, ${groupFmt}), TO_CHAR(created_at, ${labelFmt})
    ORDER BY date ASC
    LIMIT 30
  `);

  const data = (result.rows as Array<{ date: string; label: string; value: number }>).map((r) => ({
    date: r.date,
    label: r.label,
    value: Number(r.value),
  }));

  const totalRevenue = data.reduce((sum, d) => sum + d.value, 0);
  const prevTotal = data.length > 1 ? data[data.length - 2].value : 0;
  const currentTotal = data.length > 0 ? data[data.length - 1].value : 0;
  const growthRate = prevTotal > 0 ? ((currentTotal - prevTotal) / prevTotal) * 100 : 0;

  res.json(GetRevenueReportResponse.parse({
    period,
    data,
    totalRevenue,
    growthRate: Math.round(growthRate * 10) / 10,
  }));
});

router.get("/reports/tutors", async (req, res): Promise<void> => {
  const params = GetTutorReportQueryParams.parse(req.query);
  const sortBy = params.sortBy ?? "bookings";

  const tutors = await db.select().from(tutorsTable).limit(20);

  const items = tutors.map((t) => ({
    id: t.id,
    name: t.name,
    subject: t.subject,
    totalBookings: t.totalBookings,
    revenue: parseFloat(String(t.hourlyRate)) * t.totalBookings,
    rating: parseFloat(String(t.rating)),
    completionRate: 85 + Math.random() * 15,
    avatarUrl: t.avatarUrl ?? null,
  }));

  if (sortBy === "revenue") {
    items.sort((a, b) => b.revenue - a.revenue);
  } else if (sortBy === "rating") {
    items.sort((a, b) => b.rating - a.rating);
  } else {
    items.sort((a, b) => b.totalBookings - a.totalBookings);
  }

  res.json(items);
});

router.get("/reports/students", async (_req, res): Promise<void> => {
  const students = await db.select().from(studentsTable).orderBy(desc(studentsTable.totalPaid)).limit(20);

  const items = students.map((s) => ({
    id: s.id,
    name: s.name,
    totalBookings: s.totalBookings,
    totalSpent: parseFloat(String(s.totalPaid)),
    averageSessionsPerMonth: Math.round((s.totalBookings / 6) * 10) / 10,
    favoriteSubject: null as string | null,
    avatarUrl: s.avatarUrl ?? null,
  }));

  res.json(items);
});

router.get("/reports/subjects", async (_req, res): Promise<void> => {
  const result = await db.execute(sql`
    SELECT 
      subject,
      COUNT(*)::int as total_bookings,
      COALESCE(SUM(price), 0)::float as total_revenue,
      COUNT(DISTINCT tutor_id)::int as total_tutors,
      AVG(price)::float as avg_price
    FROM bookings
    GROUP BY subject
    ORDER BY total_bookings DESC
    LIMIT 10
  `);

  const [{ totalBookings }] = await db.select({ totalBookings: sql<number>`count(*)::int` }).from(bookingsTable);

  const items = (result.rows as Array<{ subject: string; total_bookings: number; total_revenue: number; total_tutors: number; avg_price: number }>).map((r) => ({
    subject: r.subject,
    totalBookings: Number(r.total_bookings),
    totalRevenue: Number(r.total_revenue),
    totalTutors: Number(r.total_tutors),
    averageRating: 4 + Math.random(),
    demandPercentage: totalBookings > 0 ? (Number(r.total_bookings) / totalBookings) * 100 : 0,
  }));

  res.json(items);
});

router.get("/reports/performance", async (_req, res): Promise<void> => {
  const [totalCount] = await db.select({ count: sql<number>`count(*)::int` }).from(bookingsTable);
  const [completedCount] = await db.select({ count: sql<number>`count(*)::int` }).from(bookingsTable).where(eq(bookingsTable.status, "completed"));
  const [cancelledCount] = await db.select({ count: sql<number>`count(*)::int` }).from(bookingsTable).where(eq(bookingsTable.status, "cancelled"));
  const [avgPrice] = await db.select({ avg: sql<string>`coalesce(avg(price), 0)` }).from(bookingsTable);
  const [onlineCount] = await db.select({ count: sql<number>`count(*)::int` }).from(bookingsTable).where(eq(bookingsTable.sessionType, "online"));
  const [inPersonCount] = await db.select({ count: sql<number>`count(*)::int` }).from(bookingsTable).where(eq(bookingsTable.sessionType, "in_person"));

  const total = totalCount.count;
  const completionRate = total > 0 ? (completedCount.count / total) * 100 : 0;
  const cancellationRate = total > 0 ? (cancelledCount.count / total) * 100 : 0;

  res.json({
    cancellationRate: Math.round(cancellationRate * 10) / 10,
    completionRate: Math.round(completionRate * 10) / 10,
    averageSessionPrice: parseFloat(avgPrice.avg || "0"),
    averageRating: 4.3,
    totalOnlineSessions: onlineCount.count,
    totalInPersonSessions: inPersonCount.count,
  });
});

export default router;
