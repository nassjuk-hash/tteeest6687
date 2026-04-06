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
  const { name, icon, color, country, description, is_active, sort_order } = req.body;
  const [r] = (await db.execute(sql`
    UPDATE curricula SET
      name = COALESCE(${name}, name),
      icon = COALESCE(${icon}, icon),
      color = COALESCE(${color}, color),
      country = COALESCE(${country}, country),
      description = COALESCE(${description}, description),
      is_active = COALESCE(${is_active}, is_active),
      sort_order = COALESCE(${sort_order}, sort_order)
    WHERE id = ${parseInt(req.params.id)}
    RETURNING *
  `)).rows as any[];
  res.json(r);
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
  const { name, level, is_active, sort_order } = req.body;
  const [r] = (await db.execute(sql`
    UPDATE grades SET
      name = COALESCE(${name}, name),
      level = COALESCE(${level}, level),
      is_active = COALESCE(${is_active}, is_active),
      sort_order = COALESCE(${sort_order}, sort_order)
    WHERE id = ${parseInt(req.params.id)}
    RETURNING *
  `)).rows as any[];
  res.json(r);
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
  const { name, icon, color, description, is_active, sort_order } = req.body;
  const [r] = (await db.execute(sql`
    UPDATE subjects SET
      name = COALESCE(${name}, name),
      icon = COALESCE(${icon}, icon),
      color = COALESCE(${color}, color),
      description = COALESCE(${description}, description),
      is_active = COALESCE(${is_active}, is_active),
      sort_order = COALESCE(${sort_order}, sort_order)
    WHERE id = ${parseInt(req.params.id)}
    RETURNING *
  `)).rows as any[];
  res.json(r);
});

router.delete("/subjects/:id", async (req, res): Promise<void> => {
  await db.execute(sql`DELETE FROM subjects WHERE id = ${parseInt(req.params.id)}`);
  res.json({ success: true });
});

export { router as curriculaRouter };
