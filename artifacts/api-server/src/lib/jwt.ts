import jwt from "jsonwebtoken";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable must be set");
}

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = "7d";

export interface StudentTokenPayload {
  studentId: number;
  email: string;
}

export function signStudentToken(payload: StudentTokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN, algorithm: "HS256" });
}

export function verifyStudentToken(token: string): StudentTokenPayload {
  const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
  return decoded as StudentTokenPayload;
}

export interface AdminTokenPayload {
  adminId: number;
  email: string;
  name: string;
}

export function signAdminToken(payload: AdminTokenPayload): string {
  return jwt.sign({ ...payload, role: "admin" }, JWT_SECRET, { expiresIn: "24h", algorithm: "HS256" });
}

export function verifyAdminToken(token: string): AdminTokenPayload {
  const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] }) as AdminTokenPayload & { role: string };
  if (decoded.role !== "admin") throw new Error("Invalid admin token");
  return { adminId: decoded.adminId, email: decoded.email, name: decoded.name };
}

export interface TutorTokenPayload {
  tutorId: number;
  email: string;
}

export function signTutorToken(payload: TutorTokenPayload): string {
  return jwt.sign({ ...payload, role: "tutor" }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN, algorithm: "HS256" });
}

export function verifyTutorToken(token: string): TutorTokenPayload {
  const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] }) as TutorTokenPayload & { role: string };
  if (decoded.role !== "tutor") throw new Error("Invalid tutor token");
  return { tutorId: decoded.tutorId, email: decoded.email };
}
