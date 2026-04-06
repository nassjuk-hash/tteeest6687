import { Request, Response, NextFunction } from "express";
import { verifyStudentToken, type StudentTokenPayload } from "../lib/jwt.js";

declare global {
  namespace Express {
    interface Request {
      student?: StudentTokenPayload;
    }
  }
}

export function studentAuthMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized: missing token" });
    return;
  }

  const token = authHeader.slice(7);
  try {
    const payload = verifyStudentToken(token);
    req.student = payload;
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized: invalid or expired token" });
  }
}
