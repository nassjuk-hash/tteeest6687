import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

// ─── Roles ───────────────────────────────────────────────────────────────────

router.get("/members/roles", async (_req, res): Promise<void> => {
  const roles = await db.execute(sql`
    SELECT r.*, COUNT(a.id)::int AS member_count
    FROM roles r
    LEFT JOIN admin_users a ON a.role_id = r.id
    GROUP BY r.id
    ORDER BY r.id
  `);
  res.json(roles.rows);
});

router.post("/members/roles", async (req, res): Promise<void> => {
  const schema = z.object({
    name: z.string().min(2),
    description: z.string().optional(),
    color: z.string().optional(),
    permissions: z.record(z.boolean()).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  const { name, description, color, permissions } = parsed.data;
  const [role] = (await db.execute(sql`
    INSERT INTO roles (name, description, color, permissions)
    VALUES (${name}, ${description ?? null}, ${color ?? "#6366f1"}, ${JSON.stringify(permissions ?? {})}::jsonb)
    RETURNING *
  `)).rows;
  res.json(role);
});

router.patch("/members/roles/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const schema = z.object({
    name: z.string().min(2).optional(),
    description: z.string().optional(),
    color: z.string().optional(),
    permissions: z.record(z.boolean()).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }

  const updates: string[] = [];
  const { name, description, color, permissions } = parsed.data;
  if (name !== undefined) updates.push(`name = '${name.replace(/'/g, "''")}'`);
  if (description !== undefined) updates.push(`description = '${description.replace(/'/g, "''")}'`);
  if (color !== undefined) updates.push(`color = '${color}'`);
  if (permissions !== undefined) updates.push(`permissions = '${JSON.stringify(permissions)}'::jsonb`);
  if (!updates.length) { res.status(400).json({ error: "No fields to update" }); return; }

  const [role] = (await db.execute(sql.raw(`UPDATE roles SET ${updates.join(", ")} WHERE id = ${id} AND is_system = false RETURNING *`))).rows;
  if (!role) { res.status(404).json({ error: "Role not found or is a system role" }); return; }
  res.json(role);
});

router.delete("/members/roles/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  await db.execute(sql`DELETE FROM roles WHERE id = ${id} AND is_system = false`);
  res.json({ success: true });
});

// ─── Admin Users ─────────────────────────────────────────────────────────────

router.get("/members/admins", async (req, res): Promise<void> => {
  const search = req.query.search as string | undefined;
  const rows = (await db.execute(sql`
    SELECT a.id, a.name, a.email, a.status, a.avatar_url, a.last_login_at AS last_login, a.created_at,
           r.id AS role_id, r.name AS role_name, r.color AS role_color
    FROM admin_users a
    LEFT JOIN roles r ON r.id = a.role_id
    ${search ? sql`WHERE a.name ILIKE ${'%' + search + '%'} OR a.email ILIKE ${'%' + search + '%'}` : sql``}
    ORDER BY a.id
  `)).rows;
  res.json({ admins: rows, total: rows.length });
});

router.post("/members/admins", async (req, res): Promise<void> => {
  const schema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
    roleId: z.number().int().optional(),
    status: z.enum(["active", "suspended"]).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  const { name, email, roleId, status } = parsed.data;
  const [admin] = (await db.execute(sql`
    INSERT INTO admin_users (name, email, role_id, status)
    VALUES (${name}, ${email}, ${roleId ?? null}, ${status ?? "active"})
    RETURNING *
  `)).rows;
  res.json(admin);
});

router.patch("/members/admins/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const schema = z.object({
    name: z.string().min(2).optional(),
    email: z.string().email().optional(),
    roleId: z.number().int().nullable().optional(),
    status: z.enum(["active", "suspended"]).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  const updates: string[] = [];
  const { name, email, roleId, status } = parsed.data;
  if (name !== undefined) updates.push(`name = '${name.replace(/'/g, "''")}'`);
  if (email !== undefined) updates.push(`email = '${email}'`);
  if (roleId !== undefined) updates.push(`role_id = ${roleId ?? "NULL"}`);
  if (status !== undefined) updates.push(`status = '${status}'`);
  if (!updates.length) { res.status(400).json({ error: "No fields to update" }); return; }
  const [admin] = (await db.execute(sql.raw(`UPDATE admin_users SET ${updates.join(", ")} WHERE id = ${id} RETURNING *`))).rows;
  if (!admin) { res.status(404).json({ error: "Admin not found" }); return; }
  res.json(admin);
});

router.delete("/members/admins/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  await db.execute(sql`DELETE FROM admin_users WHERE id = ${id}`);
  res.json({ success: true });
});

export default router;
