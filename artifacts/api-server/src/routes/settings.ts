import { Router, type IRouter } from "express";
import { db, platformSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const router: IRouter = Router();

const uploadDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const adminAvatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    cb(null, `admin_avatar_${Date.now()}${ext}`);
  },
});
const adminAvatarUpload = multer({
  storage: adminAvatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Images only"));
  },
});

const DEFAULT_SETTINGS: Record<string, string> = {
  currency: "SAR",
  primaryColor: "262 83% 58%",
  platformName: "منصة التدريس",
  commissionRate: "20",
  minWithdrawal: "100",
  emailNotifications: "true",
  pushNotifications: "true",
  paymentProvider: "stripe",
  stripePublicKey: "",
  stripeSecretKey: "",
  stripeTestMode: "true",
  adminAvatar: "",
};

async function getSettingsMap(): Promise<Record<string, string>> {
  const rows = await db.select().from(platformSettingsTable);
  const map: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

router.get("/settings", async (_req, res): Promise<void> => {
  const settings = await getSettingsMap();
  res.json(settings);
});

const PatchSettingsBody = z.record(z.string(), z.string());

router.patch("/settings", async (req, res): Promise<void> => {
  const parsed = PatchSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid settings body" });
    return;
  }

  const updates = parsed.data;
  for (const [key, value] of Object.entries(updates)) {
    const existing = await db
      .select()
      .from(platformSettingsTable)
      .where(eq(platformSettingsTable.key, key))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(platformSettingsTable)
        .set({ value, updatedAt: new Date() })
        .where(eq(platformSettingsTable.key, key));
    } else {
      await db.insert(platformSettingsTable).values({ key, value });
    }
  }

  const settings = await getSettingsMap();
  res.json(settings);
});

router.post("/settings/avatar", adminAvatarUpload.single("avatar"), async (req, res): Promise<void> => {
  if (!req.file) { res.status(400).json({ error: "No file uploaded" }); return; }
  const avatarUrl = `/api/uploads/${req.file.filename}`;
  const existing = await db.select().from(platformSettingsTable)
    .where(eq(platformSettingsTable.key, "adminAvatar")).limit(1);
  if (existing.length > 0) {
    await db.update(platformSettingsTable).set({ value: avatarUrl, updatedAt: new Date() })
      .where(eq(platformSettingsTable.key, "adminAvatar"));
  } else {
    await db.insert(platformSettingsTable).values({ key: "adminAvatar", value: avatarUrl });
  }
  res.json({ avatarUrl });
});

export default router;
