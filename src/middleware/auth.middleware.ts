import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { JwtUserPayload, UserRole } from "../types";
import { AppError } from "../utils/AppError";

function extractToken(authHeader: string | undefined): string | null {
  if (!authHeader) {
    return null;
  }

  const trimmed = authHeader.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.toLowerCase().startsWith("bearer ")) {
    const token = trimmed.slice(7).trim();
    return token || null;
  }

  // Reject other auth schemes such as "Basic <credentials>".
  if (trimmed.includes(" ")) {
    return null;
  }

  return trimmed;
}

function isValidJwtPayload(payload: unknown): payload is JwtUserPayload {
  if (typeof payload !== "object" || payload === null) {
    return false;
  }

  const record = payload as Record<string, unknown>;
  const hasValidId = typeof record.id === "number" && Number.isInteger(record.id);
  const hasValidRole =
    record.role === "attendee" || record.role === "organizer";

  return hasValidId && hasValidRole;
}

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const token = extractToken(req.headers.authorization);

  if (!token) {
    next(new AppError(401, "Authentication token is required"));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (!isValidJwtPayload(decoded)) {
      next(new AppError(401, "Invalid or expired token"));
      return;
    }

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    next();
  } catch {
    next(new AppError(401, "Invalid or expired token"));
  }
}

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, "Authentication required"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(403, "You do not have permission to perform this action")
      );
      return;
    }

    next();
  };
}

export const requireOrganizer = authorizeRoles("organizer");
// ghghj