import { Request, Response, NextFunction } from "express";
import { verifyTutorToken, type TutorTokenPayload } from "../lib/jwt.js";

declare global {
  namespace Express {
    interface Request {
      tutor?: TutorTokenPayload;
    }
  }
}

export function tutorAuthMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized: missing token" });
    return;
  }

  const token = authHeader.slice(7);
  try {
    const payload = verifyTutorToken(token);
    req.tutor = payload;
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized: invalid or expired token" });
  }
}
