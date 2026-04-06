import { Router, type IRouter } from "express";
import { db, studentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createHash } from "crypto";
import bcrypt from "bcryptjs";
import { signStudentToken } from "../lib/jwt.js";

function sha256Hash(password: string): string {
  return createHash("sha256").update(password + "tutoring_salt_2024").digest("hex");
}

const router: IRouter = Router();

const RegisterBody = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(6),
});

const LoginBody = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, email, phone, password } = parsed.data;

  const [existing] = await db.select({ id: studentsTable.id }).from(studentsTable).where(eq(studentsTable.email, email));
  if (existing) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const [student] = await db.insert(studentsTable).values({
    name,
    email,
    phone: phone ?? null,
    passwordHash,
    status: "active",
  }).returning();

  const token = signStudentToken({ studentId: student.id, email: student.email });

  res.status(201).json({
    token,
    student: {
      id: student.id,
      name: student.name,
      email: student.email,
      phone: student.phone ?? null,
      createdAt: student.createdAt.toISOString(),
    },
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, password } = parsed.data;

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.email, email));
  if (!student) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  if (!student.passwordHash) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const validBcrypt = await bcrypt.compare(password, student.passwordHash);
  const validSha256 = sha256Hash(password) === student.passwordHash;
  if (!validBcrypt && !validSha256) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  if (student.status === "banned") {
    res.status(403).json({ error: "Your account has been suspended" });
    return;
  }

  const token = signStudentToken({ studentId: student.id, email: student.email });

  res.json({
    token,
    student: {
      id: student.id,
      name: student.name,
      email: student.email,
      phone: student.phone ?? null,
      createdAt: student.createdAt.toISOString(),
    },
  });
});

export default router;
