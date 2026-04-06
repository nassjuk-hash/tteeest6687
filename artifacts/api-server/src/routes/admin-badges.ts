import { Router } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

const router = Router();

router.get("/admin/badges", async (_req, res): Promise<void> => {
  try {
    const [result] = await db.execute(sql`
      SELECT
        (SELECT count(*)::int FROM payments WHERE payment_method = 'wamid' AND receipt_status IN ('none', 'pending_review', 'pending')) AS wamid,
        (SELECT count(*)::int FROM bookings WHERE status = 'requested') AS bookings,
        (SELECT coalesce(sum(unread_count), 0)::int FROM conversations WHERE unread_count > 0) AS messages,
        (SELECT count(*)::int FROM notifications WHERE is_read = false) AS notifications,
        (SELECT count(*)::int FROM tutor_applications WHERE status = 'pending') AS applications,
        (SELECT count(*)::int FROM support_tickets WHERE status = 'open') AS support
    `);
    res.json(result);
  } catch {
    res.json({ wamid: 0, bookings: 0, messages: 0, notifications: 0, applications: 0, support: 0 });
  }
});

export default router;
