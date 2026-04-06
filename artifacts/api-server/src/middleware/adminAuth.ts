import { Request, Response, NextFunction } from "express";

export function adminAuthMiddleware(req: Request, res: Response, next: NextFunction): void {
  const adminKey = process.env.ADMIN_API_KEY;
  if (!adminKey) {
    res.status(503).json({ error: "Admin access is not configured on this server" });
    return;
  }

  const headerKey = req.headers["x-admin-api-key"];
  const providedKey = Array.isArray(headerKey) ? headerKey[0] : headerKey;

  if (!providedKey || providedKey !== adminKey) {
    res.status(403).json({ error: "Forbidden: admin access required" });
    return;
  }

  next();
}
