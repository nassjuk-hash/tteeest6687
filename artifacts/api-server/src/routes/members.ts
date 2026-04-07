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

// ─── Pending Memberships (receipt-based activation) ──────────────────────────

router.get("/members/pending-memberships", async (_req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(`
      SELECT sp.id, sp.student_id, sp.package_id, sp.package_name,
             sp.purchased_at, sp.expires_at, sp.is_active,
             sp.receipt_url, sp.receipt_status, sp.admin_notes,
             sp.remaining_sessions, sp.total_sessions,
             sp.upgrade_from_id, sp.upgrade_price,
             s.name AS student_name, s.email AS student_email, s.phone AS student_phone,
             p.price, p.permissions, p.allowed_course_ids,
             old_sp.package_name AS from_package_name
      FROM student_packages sp
      LEFT JOIN students s ON s.id = sp.student_id
      LEFT JOIN packages p ON p.id = sp.package_id
      LEFT JOIN student_packages old_sp ON old_sp.id = sp.upgrade_from_id
      WHERE sp.is_active = false AND sp.receipt_status != 'rejected'
      ORDER BY sp.purchased_at DESC
    `);
    res.json(rows);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.patch("/members/memberships/:id/activate", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const { admin_notes } = req.body;
  const client = (db as any).$client;
  try {
    // Get the record first to check if it's an upgrade
    const { rows: [record] } = await client.query(
      `SELECT * FROM student_packages WHERE id = $1`, [id]
    );
    if (!record) { res.status(404).json({ error: "Not found" }); return; }

    // If it's an upgrade, deactivate the old subscription first
    if (record.upgrade_from_id) {
      await client.query(
        `UPDATE student_packages SET is_active = false WHERE id = $1`,
        [record.upgrade_from_id]
      );
    }

    // Activate the new subscription
    const { rows } = await client.query(
      `UPDATE student_packages
       SET is_active = true, receipt_status = 'approved', admin_notes = $1
       WHERE id = $2 RETURNING *`,
      [admin_notes ?? null, id]
    );
    res.json(rows[0]);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.patch("/members/memberships/:id/reject", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const { admin_notes } = req.body;
  try {
    const { rows } = await (db as any).$client.query(
      `UPDATE student_packages
       SET receipt_status = 'rejected', admin_notes = $1
       WHERE id = $2 RETURNING *`,
      [admin_notes ?? null, id]
    );
    if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }
    res.json(rows[0]);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ─── Medical Entity Members ───────────────────────────────────────────────────

router.get("/members/entities", async (req, res): Promise<void> => {
  try {
    const memberType = req.query.member_type as string | undefined;
    const packageId = req.query.package_id as string | undefined;
    const search = req.query.search as string | undefined;

    let query = `
      SELECT m.id, m.name, m.email, m.phone, m.member_type, m.package_id,
             m.status, m.created_at,
             p.name AS package_name
      FROM members m
      LEFT JOIN packages p ON p.id = m.package_id
      WHERE 1=1
    `;
    const params: (string | number)[] = [];
    let paramIdx = 1;

    if (memberType) {
      query += ` AND m.member_type = $${paramIdx++}`;
      params.push(memberType);
    }
    if (packageId) {
      const pkgIdNum = parseInt(packageId, 10);
      if (!isNaN(pkgIdNum)) {
        query += ` AND m.package_id = $${paramIdx++}`;
        params.push(pkgIdNum);
      }
    }
    if (search) {
      query += ` AND (m.name ILIKE $${paramIdx} OR m.email ILIKE $${paramIdx++})`;
      params.push(`%${search}%`);
    }

    query += " ORDER BY m.created_at DESC";

    const { rows } = await (db as any).$client.query(query, params);
    res.json({ members: rows, total: rows.length });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/members/entities/counts", async (_req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(`
      SELECT member_type, COUNT(*)::int AS count
      FROM members
      GROUP BY member_type
    `);
    const counts: Record<string, number> = { doctor: 0, clinic: 0, insurance: 0, hospital: 0 };
    for (const row of rows) {
      counts[row.member_type] = row.count;
    }
    res.json(counts);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/members/entities", async (req, res): Promise<void> => {
  const schema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
    phone: z.string().optional(),
    member_type: z.enum(["doctor", "clinic", "insurance", "hospital"]),
    package_id: z.number().int().nullable().optional(),
    status: z.enum(["active", "suspended"]).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  const { name, email, phone, member_type, package_id, status } = parsed.data;
  try {
    const { rows: [member] } = await (db as any).$client.query(
      `INSERT INTO members (name, email, phone, member_type, package_id, status)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [name, email, phone ?? null, member_type, package_id ?? null, status ?? "active"]
    );
    res.json(member);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.patch("/members/entities/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const schema = z.object({
    name: z.string().min(2).optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    package_id: z.number().int().nullable().optional(),
    status: z.enum(["active", "suspended"]).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  const updates: string[] = [];
  const params: (string | number | null)[] = [];
  let paramIdx = 1;
  const { name, email, phone, package_id, status } = parsed.data;
  if (name !== undefined) { updates.push(`name = $${paramIdx++}`); params.push(name); }
  if (email !== undefined) { updates.push(`email = $${paramIdx++}`); params.push(email); }
  if (phone !== undefined) { updates.push(`phone = $${paramIdx++}`); params.push(phone); }
  if (package_id !== undefined) { updates.push(`package_id = $${paramIdx++}`); params.push(package_id); }
  if (status !== undefined) { updates.push(`status = $${paramIdx++}`); params.push(status); }
  if (!updates.length) { res.status(400).json({ error: "No fields to update" }); return; }
  params.push(id);
  try {
    const { rows: [member] } = await (db as any).$client.query(
      `UPDATE members SET ${updates.join(", ")} WHERE id = $${paramIdx} RETURNING *`,
      params
    );
    if (!member) { res.status(404).json({ error: "Member not found" }); return; }
    res.json(member);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.delete("/members/entities/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    await (db as any).$client.query(`DELETE FROM members WHERE id = $1`, [id]);
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
