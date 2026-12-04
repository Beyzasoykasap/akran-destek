import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { AuthUser, Role } from "@akran/shared";
import { env } from "../env";
import { forbidden, unauthorized } from "./errors";

export type AccessPayload = Pick<AuthUser, "id" | "schoolId" | "role">;

declare global {
  namespace Express {
    interface Request {
      user?: AccessPayload;
    }
  }
}

export function signAccess(p: AccessPayload) {
  return jwt.sign(p, env.JWT_ACCESS_SECRET, { expiresIn: "15m" });
}

export function signRefresh(p: AccessPayload) {
  return jwt.sign(p, env.JWT_REFRESH_SECRET, { expiresIn: "7d" });
}

export function verifyRefresh(token: string): AccessPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as AccessPayload;
}

/** Authorization: Bearer <access> */
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return next(unauthorized());
  try {
    req.user = jwt.verify(h.slice(7), env.JWT_ACCESS_SECRET) as AccessPayload;
    next();
  } catch {
    next(unauthorized("Oturum geçersiz"));
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    next();
  };
}
