import { Router, type IRouter } from "express";
import { db } from "@workspace/db";

const router: IRouter = Router();

/* ── CHAPTERS ─────────────────────────────────────────────────── */

router.get("/annual-report/chapters", async (_req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(
      `SELECT * FROM annual_report_chapters ORDER BY sort_order ASC, chapter_number ASC`
    );
    res.json(rows);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/annual-report/chapters", async (req, res): Promise<void> => {
  const { title, description, chapter_number, is_locked, is_visible, sort_order } = req.body;
  if (!title) { res.status(400).json({ error: "العنوان مطلوب" }); return; }
  try {
    const { rows } = await (db as any).$client.query(
      `INSERT INTO annual_report_chapters (title, description, chapter_number, is_locked, is_visible, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [title, description ?? null, chapter_number ?? 1, is_locked ?? false, is_visible ?? true, sort_order ?? 0]
    );
    res.status(201).json(rows[0]);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.put("/annual-report/chapters/:id", async (req, res): Promise<void> => {
  const id = req.params.id;
  const { title, description, chapter_number, is_locked, is_visible, sort_order } = req.body;
  try {
    const { rows } = await (db as any).$client.query(
      `UPDATE annual_report_chapters
       SET title=$1, description=$2, chapter_number=$3, is_locked=$4, is_visible=$5,
           sort_order=$6, updated_at=NOW()
       WHERE id=$7 RETURNING *`,
      [title, description ?? null, chapter_number, is_locked, is_visible, sort_order, id]
    );
    if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }
    res.json(rows[0]);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.patch("/annual-report/chapters/:id/lock", async (req, res): Promise<void> => {
  const id = req.params.id;
  const { is_locked } = req.body;
  try {
    const { rows } = await (db as any).$client.query(
      `UPDATE annual_report_chapters SET is_locked=$1, updated_at=NOW() WHERE id=$2 RETURNING *`,
      [is_locked, id]
    );
    res.json(rows[0]);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.delete("/annual-report/chapters/:id", async (req, res): Promise<void> => {
  try {
    await (db as any).$client.query(`DELETE FROM annual_report_chapters WHERE id=$1`, [req.params.id]);
    res.sendStatus(204);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

/* ── ACCESS REQUESTS ──────────────────────────────────────────── */

router.get("/annual-report/requests", async (_req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(
      `SELECT * FROM annual_report_requests ORDER BY created_at DESC`
    );
    res.json(rows);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.patch("/annual-report/requests/:id", async (req, res): Promise<void> => {
  const { status, notes } = req.body;
  try {
    const { rows } = await (db as any).$client.query(
      `UPDATE annual_report_requests SET status=$1, notes=$2, updated_at=NOW() WHERE id=$3 RETURNING *`,
      [status, notes ?? null, req.params.id]
    );
    res.json(rows[0]);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.delete("/annual-report/requests/:id", async (req, res): Promise<void> => {
  try {
    await (db as any).$client.query(`DELETE FROM annual_report_requests WHERE id=$1`, [req.params.id]);
    res.sendStatus(204);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

/* ── PUBLIC SUBMIT REQUEST (website) ──────────────────────────── */

router.post("/public/annual-report/request", async (req, res): Promise<void> => {
  const { full_name, email, organization, message } = req.body;
  if (!full_name || !email) { res.status(400).json({ error: "الاسم والبريد مطلوبان" }); return; }
  try {
    const { rows } = await (db as any).$client.query(
      `INSERT INTO annual_report_requests (full_name, email, organization, message)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [full_name, email, organization ?? null, message ?? null]
    );
    res.status(201).json(rows[0]);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

/* ── PUBLIC GET CHAPTERS (website) ───────────────────────────── */

router.get("/public/annual-report/chapters", async (_req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(
      `SELECT id, title, description, chapter_number, is_locked, sort_order
       FROM annual_report_chapters WHERE is_visible=true ORDER BY sort_order ASC`
    );
    res.json(rows);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

export default router;
