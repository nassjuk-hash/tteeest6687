import { Router, type IRouter } from "express";
import { db, tutorsTable, studentsTable, bookingsTable, packagesTable } from "@workspace/db";
import { sql, eq, asc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/public/stats", async (_req, res): Promise<void> => {
  const [tutorRow] = await db.select({ count: sql<number>`count(*)::int` }).from(tutorsTable).where(eq(tutorsTable.status, "active"));
  const [studentRow] = await db.select({ count: sql<number>`count(*)::int` }).from(studentsTable);
  const [bookingRow] = await db.select({ count: sql<number>`count(*)::int` }).from(bookingsTable);
  const subjectRow = await db.selectDistinct({ subject: tutorsTable.subject }).from(tutorsTable).where(eq(tutorsTable.status, "active"));

  res.json({
    totalTutors: tutorRow?.count ?? 0,
    totalStudents: studentRow?.count ?? 0,
    totalBookings: bookingRow?.count ?? 0,
    totalSubjects: subjectRow.length,
  });
});

router.get("/public/tutors/:id/availability", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  
  const weekdays = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const times = ["09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00"];
  
  const existingBookings = await db.select({ date: bookingsTable.date })
    .from(bookingsTable)
    .where(eq(bookingsTable.tutorId, id));
  
  const bookedSlots = new Set(existingBookings.map(b => b.date));
  
  const today = new Date();
  const slots: string[] = [];
  
  for (let day = 1; day <= 14; day++) {
    const date = new Date(today);
    date.setDate(today.getDate() + day);
    const dateStr = date.toISOString().split("T")[0];
    
    const dayOfWeek = date.getDay();
    if (dayOfWeek === 5) continue;
    
    for (const time of times) {
      const slot = `${dateStr}T${time}`;
      if (!bookedSlots.has(slot)) {
        slots.push(slot);
      }
    }
  }
  
  res.json({
    tutorId: id,
    availableSlots: slots,
    unavailableDates: [],
  });
});

router.get("/public/packages", async (_req, res): Promise<void> => {
  const packages = await db
    .select()
    .from(packagesTable)
    .where(eq(packagesTable.isActive, true))
    .orderBy(asc(packagesTable.sortOrder), asc(packagesTable.price));

  res.json(packages.map(p => ({
    id: p.id,
    name: p.name,
    sessions: p.sessions,
    price: parseFloat(String(p.price)),
    originalPrice: p.originalPrice ? parseFloat(String(p.originalPrice)) : null,
    sessionDuration: p.sessionDuration,
    validityDays: p.validityDays,
    description: p.description ?? null,
    features: (p.features as { text: string; included: boolean }[]) ?? [],
    sortOrder: p.sortOrder,
    permissions: (p.permissions as string[]) ?? [],
    allowedCourseIds: (p.allowedCourseIds as number[]) ?? [],
  })));
});

export default router;
