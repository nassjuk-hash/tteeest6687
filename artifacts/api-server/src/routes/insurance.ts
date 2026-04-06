import { Router, type IRouter } from "express";
import { db } from "@workspace/db";

const router: IRouter = Router();

router.get("/insurance-companies", async (_req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(
      `SELECT * FROM insurance_companies ORDER BY is_partner DESC, is_active DESC, name ASC`
    );
    res.json(rows);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/insurance-companies/:id", async (req, res): Promise<void> => {
  try {
    const { rows } = await (db as any).$client.query(
      `SELECT * FROM insurance_companies WHERE id = $1`, [req.params.id]
    );
    if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }
    res.json(rows[0]);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/insurance-companies", async (req, res): Promise<void> => {
  const {
    name, name_en, license_number, contact_person, email, phone,
    address, city, country, website, coverage_types, notes,
    is_active, is_partner, logo_url,
  } = req.body;
  if (!name) { res.status(400).json({ error: "name required" }); return; }
  try {
    const { rows } = await (db as any).$client.query(
      `INSERT INTO insurance_companies
        (name, name_en, license_number, contact_person, email, phone,
         address, city, country, website, coverage_types, notes,
         is_active, is_partner, logo_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [
        name, name_en ?? null, license_number ?? null, contact_person ?? null,
        email ?? null, phone ?? null, address ?? null, city ?? null,
        country ?? "Kuwait", website ?? null,
        JSON.stringify(coverage_types ?? []), notes ?? null,
        is_active ?? true, is_partner ?? false, logo_url ?? null,
      ]
    );
    res.status(201).json(rows[0]);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.put("/insurance-companies/:id", async (req, res): Promise<void> => {
  const id = req.params.id;
  const fields = req.body as Record<string, any>;
  const allowed = [
    "name", "name_en", "license_number", "contact_person", "email", "phone",
    "address", "city", "country", "website", "coverage_types", "notes",
    "is_active", "is_partner", "logo_url",
  ];
  const updates: string[] = [];
  const values: any[] = [];
  allowed.forEach((key) => {
    if (key in fields) {
      updates.push(`${key} = $${values.length + 1}`);
      values.push(key === "coverage_types" ? JSON.stringify(fields[key]) : fields[key]);
    }
  });
  if (!updates.length) { res.status(400).json({ error: "No fields" }); return; }
  updates.push(`updated_at = NOW()`);
  values.push(id);
  try {
    const { rows } = await (db as any).$client.query(
      `UPDATE insurance_companies SET ${updates.join(", ")} WHERE id = $${values.length} RETURNING *`,
      values
    );
    if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }
    res.json(rows[0]);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.delete("/insurance-companies/:id", async (req, res): Promise<void> => {
  try {
    await (db as any).$client.query(`DELETE FROM insurance_companies WHERE id = $1`, [req.params.id]);
    res.status(204).send();
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
