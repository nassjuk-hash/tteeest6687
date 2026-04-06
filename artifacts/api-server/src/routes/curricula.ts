import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

/* ─── Helpers ─────────────────────────────────────────────────────────────── */
async function queryCurricula() {
  const res = await db.execute(sql`
    SELECT c.*,
      json_agg(
        json_build_object(
          'id', g.id, 'name', g.name, 'level', g.level,
          'isActive', g.is_active, 'sortOrder', g.sort_order
        ) ORDER BY g.sort_order
      ) FILTER (WHERE g.id IS NOT NULL) AS grades
    FROM curricula c
    LEFT JOIN grades g ON g.curriculum_id = c.id
    GROUP BY c.id
    ORDER BY c.sort_order
  `);
  return (res.rows ?? res) as any[];
}

async function querySubjects(curriculumId?: number, gradeId?: number) {
  let where = "WHERE 1=1";
  if (curriculumId) where += ` AND (s.curriculum_id = ${curriculumId} OR s.curriculum_id IS NULL)`;
  if (gradeId) where += ` AND (s.grade_id = ${gradeId} OR s.grade_id IS NULL)`;
  const res = await db.execute(sql.raw(`
    SELECT s.*, g.name AS grade_name, c.name AS curriculum_name
    FROM subjects s
    LEFT JOIN grades g ON g.id = s.grade_id
    LEFT JOIN curricula c ON c.id = s.curriculum_id
    ${where}
    ORDER BY s.sort_order, s.id
  `));
  return (res.rows ?? res) as any[];
}

/* ─── Curricula ───────────────────────────────────────────────────────────── */
router.get("/curricula", async (_req, res): Promise<void> => {
  const rows = await queryCurricula();
  res.json({ curricula: rows });
});

router.post("/curricula", async (req, res): Promise<void> => {
  const { name, icon, color, country, description } = req.body;
  if (!name) { res.status(400).json({ error: "name required" }); return; }
  const [r] = (await db.execute(sql`
    INSERT INTO curricula (name, icon, color, country, description)
    VALUES (${name}, ${icon ?? "📚"}, ${color ?? "#3b82f6"}, ${country ?? "all"}, ${description ?? null})
    RETURNING *
  `)).rows as any[];
  res.json(r);
});

router.patch("/curricula/:id", async (req, res): Promise<void> => {
  try {
    const { name, icon, color, country, description, is_active, sort_order } = req.body;
    const id = parseInt(req.params.id);
    const sets: string[] = []; const vals: any[] = []; let i = 1;
    if (name !== undefined) { sets.push(`name = $${i++}`); vals.push(name); }
    if (icon !== undefined) { sets.push(`icon = $${i++}`); vals.push(icon); }
    if (color !== undefined) { sets.push(`color = $${i++}`); vals.push(color); }
    if (country !== undefined) { sets.push(`country = $${i++}`); vals.push(country); }
    if (description !== undefined) { sets.push(`description = $${i++}`); vals.push(description); }
    if (is_active !== undefined) { sets.push(`is_active = $${i++}`); vals.push(is_active); }
    if (sort_order !== undefined) { sets.push(`sort_order = $${i++}`); vals.push(sort_order); }
    if (sets.length === 0) { res.status(400).json({ error: "no fields to update" }); return; }
    vals.push(id);
    const { rows } = await (db as any).$client.query(
      `UPDATE curricula SET ${sets.join(", ")} WHERE id = $${i} RETURNING *`, vals
    );
    res.json(rows[0]);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

router.delete("/curricula/:id", async (req, res): Promise<void> => {
  await db.execute(sql`DELETE FROM curricula WHERE id = ${parseInt(req.params.id)}`);
  res.json({ success: true });
});

/* ─── Grades ──────────────────────────────────────────────────────────────── */
router.get("/grades", async (req, res): Promise<void> => {
  const cid = req.query.curriculumId ? parseInt(req.query.curriculumId as string) : null;
  let q = "SELECT g.*, c.name AS curriculum_name FROM grades g JOIN curricula c ON c.id = g.curriculum_id";
  if (cid) q += ` WHERE g.curriculum_id = ${cid}`;
  q += " ORDER BY g.curriculum_id, g.sort_order";
  const rows = (await db.execute(sql.raw(q))).rows;
  res.json({ grades: rows });
});

router.post("/grades", async (req, res): Promise<void> => {
  const { curriculumId, name, level } = req.body;
  if (!curriculumId || !name) { res.status(400).json({ error: "curriculumId and name required" }); return; }
  const [r] = (await db.execute(sql`
    INSERT INTO grades (curriculum_id, name, level)
    VALUES (${curriculumId}, ${name}, ${level ?? 1})
    RETURNING *
  `)).rows as any[];
  res.json(r);
});

router.patch("/grades/:id", async (req, res): Promise<void> => {
  try {
    const { name, level, is_active, sort_order } = req.body;
    const id = parseInt(req.params.id);
    const sets: string[] = []; const vals: any[] = []; let i = 1;
    if (name !== undefined) { sets.push(`name = $${i++}`); vals.push(name); }
    if (level !== undefined) { sets.push(`level = $${i++}`); vals.push(level); }
    if (is_active !== undefined) { sets.push(`is_active = $${i++}`); vals.push(is_active); }
    if (sort_order !== undefined) { sets.push(`sort_order = $${i++}`); vals.push(sort_order); }
    if (sets.length === 0) { res.status(400).json({ error: "no fields to update" }); return; }
    vals.push(id);
    const { rows } = await (db as any).$client.query(
      `UPDATE grades SET ${sets.join(", ")} WHERE id = $${i} RETURNING *`, vals
    );
    res.json(rows[0]);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

router.delete("/grades/:id", async (req, res): Promise<void> => {
  await db.execute(sql`DELETE FROM grades WHERE id = ${parseInt(req.params.id)}`);
  res.json({ success: true });
});

/* ─── Subjects ────────────────────────────────────────────────────────────── */
router.get("/subjects", async (req, res): Promise<void> => {
  const cid = req.query.curriculumId ? parseInt(req.query.curriculumId as string) : undefined;
  const gid = req.query.gradeId ? parseInt(req.query.gradeId as string) : undefined;
  const rows = await querySubjects(cid, gid);
  res.json({ subjects: rows });
});

router.post("/subjects", async (req, res): Promise<void> => {
  const { name, icon, color, description } = req.body;
  const curriculumId = req.body.curriculumId ?? req.body.curriculum_id ?? null;
  const gradeId = req.body.gradeId ?? req.body.grade_id ?? null;
  if (!name) { res.status(400).json({ error: "name required" }); return; }
  const [r] = (await db.execute(sql`
    INSERT INTO subjects (curriculum_id, grade_id, name, icon, color, description)
    VALUES (${curriculumId}, ${gradeId}, ${name}, ${icon ?? "📖"}, ${color ?? "#6366f1"}, ${description ?? null})
    RETURNING *
  `)).rows as any[];
  res.json(r);
});

router.patch("/subjects/:id", async (req, res): Promise<void> => {
  try {
    const { name, icon, color, description, is_active, sort_order } = req.body;
    const id = parseInt(req.params.id);
    const curriculumId = "curriculumId" in req.body ? req.body.curriculumId : "curriculum_id" in req.body ? req.body.curriculum_id : undefined;
    const gradeId = "gradeId" in req.body ? req.body.gradeId : "grade_id" in req.body ? req.body.grade_id : undefined;

    const sets: string[] = [];
    const vals: any[] = [];
    let i = 1;
    if (name !== undefined) { sets.push(`name = $${i++}`); vals.push(name); }
    if (icon !== undefined) { sets.push(`icon = $${i++}`); vals.push(icon); }
    if (color !== undefined) { sets.push(`color = $${i++}`); vals.push(color); }
    if (description !== undefined) { sets.push(`description = $${i++}`); vals.push(description); }
    if (is_active !== undefined) { sets.push(`is_active = $${i++}`); vals.push(is_active); }
    if (sort_order !== undefined) { sets.push(`sort_order = $${i++}`); vals.push(sort_order); }
    if (curriculumId !== undefined) { sets.push(`curriculum_id = $${i++}`); vals.push(curriculumId ?? null); }
    if (gradeId !== undefined) { sets.push(`grade_id = $${i++}`); vals.push(gradeId ?? null); }
    if (sets.length === 0) { res.status(400).json({ error: "no fields to update" }); return; }
    vals.push(id);
    const { rows } = await (db as any).$client.query(
      `UPDATE subjects SET ${sets.join(", ")} WHERE id = $${i} RETURNING *`,
      vals
    );
    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/subjects/:id", async (req, res): Promise<void> => {
  await db.execute(sql`DELETE FROM subjects WHERE id = ${parseInt(req.params.id)}`);
  res.json({ success: true });
});

export { router as curriculaRouter };
