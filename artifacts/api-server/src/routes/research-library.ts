import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const router: IRouter = Router();

const uploadsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../uploads/library");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `lib_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "image/jpeg", "image/png", "image/gif",
      "text/plain",
    ];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("نوع الملف غير مسموح به"));
  },
});

// ─── ADMIN ROUTES ─────────────────────────────────────────────────────────────

// GET all items (admin)
router.get("/research-library", async (_req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(
      `SELECT * FROM research_library ORDER BY created_at DESC`
    );
    res.json(rows);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// GET single item
router.get("/research-library/:id", async (req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(
      `SELECT * FROM research_library WHERE id = $1`, [req.params.id]
    );
    if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }
    res.json(rows[0]);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// POST create (with optional file upload)
router.post("/research-library", upload.single("file"), async (req, res): Promise<void> => {
  const { title, description, category, required_membership, author, tags, is_active } = req.body;
  if (!title) { res.status(400).json({ error: "العنوان مطلوب" }); return; }

  let file_url: string | null = null;
  let file_name: string | null = null;
  let file_size: number | null = null;
  let file_type: string | null = null;

  if (req.file) {
    file_url = `/api/uploads/library/${req.file.filename}`;
    file_name = req.file.originalname;
    file_size = req.file.size;
    file_type = req.file.mimetype;
  }

  try {
    const parsedTags = tags ? (typeof tags === "string" ? JSON.parse(tags) : tags) : [];
    const { rows } = await (db as any).$client.query(
      `INSERT INTO research_library
        (title, description, file_url, file_name, file_size, file_type,
         category, required_membership, author, tags, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        title, description ?? null, file_url, file_name, file_size, file_type,
        category ?? "عام", required_membership ?? "member",
        author ?? null, JSON.stringify(parsedTags),
        is_active === "false" ? false : true,
      ]
    );
    res.status(201).json(rows[0]);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// PUT update (with optional new file)
router.put("/research-library/:id", upload.single("file"), async (req, res): Promise<void> => {
  const id = req.params.id;
  const { title, description, category, required_membership, author, tags, is_active } = req.body;

  const sets: string[] = [];
  const vals: any[] = [];

  const addField = (col: string, val: any) => {
    sets.push(`${col} = $${vals.length + 1}`);
    vals.push(val);
  };

  if (title !== undefined) addField("title", title);
  if (description !== undefined) addField("description", description || null);
  if (category !== undefined) addField("category", category);
  if (required_membership !== undefined) addField("required_membership", required_membership);
  if (author !== undefined) addField("author", author || null);
  if (tags !== undefined) addField("tags", typeof tags === "string" ? tags : JSON.stringify(tags));
  if (is_active !== undefined) addField("is_active", is_active === "false" ? false : is_active === "true" ? true : is_active);

  if (req.file) {
    addField("file_url", `/api/uploads/library/${req.file.filename}`);
    addField("file_name", req.file.originalname);
    addField("file_size", req.file.size);
    addField("file_type", req.file.mimetype);
  }

  if (!sets.length) { res.status(400).json({ error: "No fields" }); return; }
  sets.push(`updated_at = NOW()`);
  vals.push(id);

  try {
    const { rows } = await (db as any).$client.query(
      `UPDATE research_library SET ${sets.join(", ")} WHERE id = $${vals.length} RETURNING *`,
      vals
    );
    if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }
    res.json(rows[0]);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE
router.delete("/research-library/:id", async (req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(
      `DELETE FROM research_library WHERE id = $1 RETURNING file_url`, [req.params.id]
    );
    // Try to remove the file from disk
    if (rows[0]?.file_url) {
      const filePath = path.join(uploadsDir, path.basename(rows[0].file_url));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    res.status(204).send();
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Increment download count
router.post("/research-library/:id/download", async (req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(
      `UPDATE research_library SET download_count = download_count + 1 WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ─── PUBLIC ROUTE ─────────────────────────────────────────────────────────────

// Public download redirect (increments count + serves file)
router.get("/public/research-library/:id/download", async (req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(
      `UPDATE research_library SET download_count = download_count + 1
       WHERE id = $1 AND is_active = true RETURNING file_url, file_name`,
      [req.params.id]
    );
    if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }
    if (!rows[0].file_url) { res.status(404).json({ error: "No file" }); return; }
    res.redirect(rows[0].file_url);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Public listing (website)
router.get("/public/research-library", async (req, res): Promise<void> => {
  try {
    const { category } = req.query;
    let query = `SELECT id, title, description, file_type, category, required_membership, author, tags, download_count, created_at FROM research_library WHERE is_active = true`;
    const params: any[] = [];
    if (category) {
      params.push(category);
      query += ` AND category = $${params.length}`;
    }
    query += ` ORDER BY created_at DESC`;
    const { rows } = await (db as any).$client.query(query, params);
    res.json(rows);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Public categories list
router.get("/public/research-library/categories", async (_req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(
      `SELECT category, COUNT(*) as count FROM research_library WHERE is_active = true GROUP BY category ORDER BY count DESC`
    );
    res.json(rows);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
