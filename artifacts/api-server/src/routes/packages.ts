import { Router, type IRouter } from "express";
import { db, packagesTable, studentPackagesTable } from "@workspace/db";
import { eq, desc, and, or, isNull, gt, asc } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const FeatureSchema = z.object({ text: z.string(), included: z.boolean() });

const PackageBodySchema = z.object({
  name: z.string().min(1),
  sessions: z.number().int().min(1),
  price: z.number().min(0),
  originalPrice: z.number().min(0).nullable().optional(),
  sessionDuration: z.string().default("45"),
  validityDays: z.number().int().min(1),
  packageType: z.enum(["general", "tutor_specific"]).default("general"),
  tutorId: z.number().int().nullable().optional(),
  tutorName: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
  description: z.string().nullable().optional(),
  features: z.array(FeatureSchema).default([]),
  permissions: z.array(z.string()).default([]),
  allowedCourseIds: z.array(z.number().int()).default([]),
  sortOrder: z.number().int().default(0),
});

function mapPackage(p: typeof packagesTable.$inferSelect) {
  return {
    id: p.id,
    name: p.name,
    sessions: p.sessions,
    price: parseFloat(String(p.price)),
    originalPrice: p.originalPrice ? parseFloat(String(p.originalPrice)) : null,
    sessionDuration: p.sessionDuration,
    validityDays: p.validityDays,
    packageType: p.packageType as "general" | "tutor_specific",
    tutorId: p.tutorId ?? null,
    tutorName: p.tutorName ?? null,
    isActive: p.isActive,
    description: p.description ?? null,
    features: (p.features as { text: string; included: boolean }[]) ?? [],
    permissions: (p.permissions as string[]) ?? [],
    allowedCourseIds: (p.allowedCourseIds as number[]) ?? [],
    sortOrder: p.sortOrder,
    createdAt: p.createdAt.toISOString(),
  };
}

function mapStudentPackage(sp: typeof studentPackagesTable.$inferSelect) {
  return {
    id: sp.id,
    studentId: sp.studentId,
    packageId: sp.packageId,
    remainingSessions: sp.remainingSessions,
    purchasedAt: sp.purchasedAt.toISOString(),
    expiresAt: sp.expiresAt?.toISOString() ?? null,
    isActive: sp.isActive,
  };
}

router.get("/packages", async (_req, res): Promise<void> => {
  const packages = await db.select().from(packagesTable).orderBy(asc(packagesTable.sortOrder), desc(packagesTable.createdAt));
  res.json(packages.map(mapPackage));
});

router.post("/packages", async (req, res): Promise<void> => {
  const parsed = PackageBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  const [pkg] = await db.insert(packagesTable).values({
    name: data.name,
    sessions: data.sessions,
    price: String(data.price),
    originalPrice: data.originalPrice != null ? String(data.originalPrice) : null,
    sessionDuration: data.sessionDuration,
    validityDays: data.validityDays,
    packageType: data.packageType,
    tutorId: data.tutorId ?? null,
    tutorName: data.tutorName ?? null,
    isActive: data.isActive,
    description: data.description ?? null,
    features: data.features,
    permissions: data.permissions ?? [],
    allowedCourseIds: data.allowedCourseIds ?? [],
    sortOrder: data.sortOrder,
  }).returning();
  res.status(201).json(mapPackage(pkg));
});

router.put("/packages/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const parsed = PackageBodySchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.sessions !== undefined) updateData.sessions = data.sessions;
  if (data.price !== undefined) updateData.price = String(data.price);
  if (data.originalPrice !== undefined) updateData.originalPrice = data.originalPrice != null ? String(data.originalPrice) : null;
  if (data.sessionDuration !== undefined) updateData.sessionDuration = data.sessionDuration;
  if (data.validityDays !== undefined) updateData.validityDays = data.validityDays;
  if (data.packageType !== undefined) updateData.packageType = data.packageType;
  if (data.tutorId !== undefined) updateData.tutorId = data.tutorId;
  if (data.tutorName !== undefined) updateData.tutorName = data.tutorName;
  if (data.isActive !== undefined) updateData.isActive = data.isActive;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.features !== undefined) updateData.features = data.features;
  if (data.permissions !== undefined) updateData.permissions = data.permissions;
  if (data.allowedCourseIds !== undefined) updateData.allowedCourseIds = data.allowedCourseIds;
  if (data.sortOrder !== undefined) updateData.sortOrder = data.sortOrder;

  const [pkg] = await db.update(packagesTable).set(updateData).where(eq(packagesTable.id, id)).returning();
  if (!pkg) {
    res.status(404).json({ error: "Package not found" });
    return;
  }

  res.json(mapPackage(pkg));
});

router.delete("/packages/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [pkg] = await db.delete(packagesTable).where(eq(packagesTable.id, id)).returning();
  if (!pkg) {
    res.status(404).json({ error: "Package not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/student-packages", async (req, res): Promise<void> => {
  const QueryParams = z.object({ studentId: z.coerce.number().int().optional() });
  const parsed = QueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const now = new Date();
  const conditions = [
    eq(studentPackagesTable.isActive, true),
    or(isNull(studentPackagesTable.expiresAt), gt(studentPackagesTable.expiresAt, now)),
  ];
  if (parsed.data.studentId) {
    conditions.push(eq(studentPackagesTable.studentId, parsed.data.studentId));
  }

  const packages = await db.select().from(studentPackagesTable)
    .where(and(...conditions))
    .orderBy(desc(studentPackagesTable.purchasedAt));

  res.json(packages.map(mapStudentPackage));
});

router.post("/student-packages", async (req, res): Promise<void> => {
  const Body = z.object({
    studentId: z.number().int(),
    packageId: z.number().int(),
  });

  const parsed = Body.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [pkg] = await db.select().from(packagesTable).where(eq(packagesTable.id, parsed.data.packageId));
  if (!pkg || !pkg.isActive) {
    res.status(404).json({ error: "Package not found or inactive" });
    return;
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + pkg.validityDays);

  const [studentPackage] = await db.insert(studentPackagesTable).values({
    studentId: parsed.data.studentId,
    packageId: parsed.data.packageId,
    remainingSessions: pkg.sessions,
    expiresAt,
    isActive: true,
  }).returning();

  res.status(201).json(mapStudentPackage(studentPackage));
});

export default router;
