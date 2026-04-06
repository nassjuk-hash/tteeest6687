import { Router, type IRouter } from "express";
import { db, tutorsTable, studentsTable, bookingsTable, transactionsTable } from "@workspace/db";
import { sql, eq, gte, desc } from "drizzle-orm";
import {
  GetDashboardStatsResponse,
  GetBookingsChartResponse,
  GetRevenueChartResponse,
  GetTopTutorsResponse,
  GetBookingsChartQueryParams,
  GetRevenueChartQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/stats", async (req, res): Promise<void> => {
  const [tutorCount] = await db.select({ count: sql<number>`count(*)::int` }).from(tutorsTable);
  const [studentCount] = await db.select({ count: sql<number>`count(*)::int` }).from(studentsTable);
  const [bookingCount] = await db.select({ count: sql<number>`count(*)::int` }).from(bookingsTable);
  const [pendingTutors] = await db.select({ count: sql<number>`count(*)::int` }).from(tutorsTable).where(eq(tutorsTable.status, "pending"));
  const [activeBookings] = await db.select({ count: sql<number>`count(*)::int` }).from(bookingsTable).where(eq(bookingsTable.status, "confirmed"));
  const [totalRevenue] = await db.select({ sum: sql<string>`coalesce(sum(amount), 0)` }).from(transactionsTable).where(eq(transactionsTable.type, "payment"));
  
  const thisMonth = new Date();
  thisMonth.setDate(1);
  thisMonth.setHours(0, 0, 0, 0);
  
  const [monthlyRevenue] = await db.select({ sum: sql<string>`coalesce(sum(amount), 0)` }).from(transactionsTable).where(sql`type = 'payment' AND created_at >= ${thisMonth.toISOString()}`);
  
  const completedCount = await db.select({ count: sql<number>`count(*)::int` }).from(bookingsTable).where(eq(bookingsTable.status, "completed"));
  const totalCount = bookingCount.count;
  const completionRate = totalCount > 0 ? (completedCount[0].count / totalCount) * 100 : 0;

  res.json(GetDashboardStatsResponse.parse({
    totalTutors: tutorCount.count,
    totalStudents: studentCount.count,
    totalBookings: bookingCount.count,
    totalRevenue: parseFloat(totalRevenue.sum || "0"),
    monthlyRevenue: parseFloat(monthlyRevenue.sum || "0"),
    pendingTutors: pendingTutors.count,
    activeBookings: activeBookings.count,
    completionRate: Math.round(completionRate * 10) / 10,
  }));
});

router.get("/dashboard/bookings-chart", async (req, res): Promise<void> => {
  const params = GetBookingsChartQueryParams.parse(req.query);
  const days = params.days ?? 30;
  
  const result = await db.execute(sql`
    SELECT 
      DATE(created_at) as date,
      COUNT(*)::int as value
    FROM bookings
    WHERE created_at >= NOW() - INTERVAL '${sql.raw(days.toString())} days'
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `);
  
  const data = (result.rows as Array<{ date: Date; value: number }>).map((row) => ({
    date: row.date instanceof Date ? row.date.toISOString().split("T")[0] : String(row.date),
    label: row.date instanceof Date ? row.date.toISOString().split("T")[0] : String(row.date),
    value: Number(row.value),
  }));

  res.json(GetBookingsChartResponse.parse(data));
});

router.get("/dashboard/revenue-chart", async (req, res): Promise<void> => {
  const params = GetRevenueChartQueryParams.parse(req.query);
  const months = params.months ?? 12;

  const result = await db.execute(sql`
    SELECT 
      TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') as date,
      TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') as label,
      COALESCE(SUM(amount), 0)::float as value
    FROM transactions
    WHERE type = 'payment' AND created_at >= NOW() - INTERVAL '${sql.raw(months.toString())} months'
    GROUP BY DATE_TRUNC('month', created_at)
    ORDER BY date ASC
  `);

  const data = (result.rows as Array<{ date: string; label: string; value: number }>).map((row) => ({
    date: row.date,
    label: row.label,
    value: Number(row.value),
  }));

  res.json(GetRevenueChartResponse.parse(data));
});

router.get("/dashboard/top-tutors", async (req, res): Promise<void> => {
  const tutors = await db
    .select({
      id: tutorsTable.id,
      name: tutorsTable.name,
      subject: tutorsTable.subject,
      rating: tutorsTable.rating,
      totalBookings: tutorsTable.totalBookings,
      avatarUrl: tutorsTable.avatarUrl,
    })
    .from(tutorsTable)
    .where(eq(tutorsTable.status, "active"))
    .orderBy(desc(tutorsTable.totalBookings))
    .limit(5);

  // Compute revenue per tutor from transactions
  const enriched = await Promise.all(
    tutors.map(async (t) => {
      const [rev] = await db
        .select({ sum: sql<string>`coalesce(sum(amount), 0)` })
        .from(transactionsTable)
        .where(sql`related_entity_id = ${t.id} AND related_entity_type = 'tutor' AND type = 'payment'`);
      return {
        id: t.id,
        name: t.name,
        subject: t.subject,
        rating: parseFloat(String(t.rating)),
        totalBookings: t.totalBookings,
        totalRevenue: parseFloat(rev.sum || "0"),
        avatarUrl: t.avatarUrl ?? null,
      };
    })
  );

  res.json(GetTopTutorsResponse.parse(enriched));
});

export default router;
