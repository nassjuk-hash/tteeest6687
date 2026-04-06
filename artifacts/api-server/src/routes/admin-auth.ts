import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { signAdminToken, verifyAdminToken } from "../lib/jwt.js";

const router: IRouter = Router();

/* ── POST /admin/login ───────────────────────────────────────────────────── */
router.post("/admin/login", async (req, res): Promise<void> => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    res.status(400).json({ error: "البريد الإلكتروني وكلمة المرور مطلوبان" });
    return;
  }

  const result = await db.execute(
    sql`SELECT id, name, email, password_hash, status FROM admin_users WHERE email = ${email} LIMIT 1`
  );

  const admin = result.rows[0] as {
    id: number; name: string; email: string;
    password_hash: string | null; status: string;
  } | undefined;

  if (!admin || !admin.password_hash) {
    res.status(401).json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" });
    return;
  }

  if (admin.status !== "active") {
    res.status(403).json({ error: "الحساب موقوف" });
    return;
  }

  const valid = await bcrypt.compare(password, admin.password_hash);
  if (!valid) {
    res.status(401).json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" });
    return;
  }

  /* Update last_login_at */
  await db.execute(sql`UPDATE admin_users SET last_login_at = NOW() WHERE id = ${admin.id}`);

  const token = signAdminToken({ adminId: admin.id, email: admin.email, name: admin.name });

  res.json({ token, admin: { id: admin.id, name: admin.name, email: admin.email } });
});

/* ── GET /admin/me ────────────────────────────────────────────────────────── */
router.get("/admin/me", async (req, res): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const payload = verifyAdminToken(authHeader.slice(7));
    res.json({ admin: payload });
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
});

export default router;
