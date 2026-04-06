import { Router, type IRouter } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq, sql, desc } from "drizzle-orm";
import {
  ListNotificationsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapNotification(n: typeof notificationsTable.$inferSelect) {
  return {
    id: n.id,
    type: n.type as "new_booking" | "new_tutor" | "payment" | "cancellation" | "review" | "withdrawal",
    title: n.title,
    message: n.message,
    isRead: n.isRead,
    createdAt: n.createdAt.toISOString(),
    relatedEntityId: n.relatedEntityId ?? null,
  };
}

router.get("/notifications", async (req, res): Promise<void> => {
  const params = ListNotificationsQueryParams.parse(req.query);
  
  let notifications;
  if (params.unreadOnly) {
    notifications = await db.select().from(notificationsTable).where(eq(notificationsTable.isRead, false)).orderBy(desc(notificationsTable.createdAt));
  } else {
    notifications = await db.select().from(notificationsTable).orderBy(desc(notificationsTable.createdAt));
  }

  res.json(notifications.map(mapNotification));
});

router.patch("/notifications/:id/read", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [notification] = await db.update(notificationsTable).set({ isRead: true }).where(eq(notificationsTable.id, id)).returning();
  if (!notification) {
    res.status(404).json({ error: "Notification not found" });
    return;
  }

  res.json(mapNotification(notification));
});

router.patch("/notifications/read-all", async (_req, res): Promise<void> => {
  const result = await db.update(notificationsTable).set({ isRead: true }).where(eq(notificationsTable.isRead, false)).returning();
  res.json({ updated: result.length });
});

export default router;
