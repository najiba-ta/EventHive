import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError";
import { ErrorDetail } from "../types";

interface PgDatabaseError extends Error {
  code?: string;
}

interface JsonSyntaxError extends SyntaxError {
  status?: number;
  body?: unknown;
}

function isPgError(err: unknown): err is PgDatabaseError {
  return typeof err === "object" && err !== null && "code" in err;
}

function isJsonSyntaxError(err: unknown): err is JsonSyntaxError {
  return (
    err instanceof SyntaxError &&
    "body" in err &&
    (err as JsonSyntaxError).status === 400
  );
}

export function notFoundHandler(
  _req: Request,
  _res: Response,
  next: NextFunction
): void {
  next(new AppError(404, "Route not found"));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    const response: {
      success: false;
      message: string;
      errors?: ErrorDetail[];
    } = {
      success: false,
      message: err.message,
    };

    if (err.errors && err.errors.length > 0) {
      response.errors = err.errors;
    }

    res.status(err.statusCode).json(response);
    return;
  }

  if (err instanceof ZodError) {
    const errors: ErrorDetail[] = err.issues.map((issue) => ({
      field: issue.path.join(".") || "input",
      message: issue.message,
    }));

    res.status(400).json({
      success: false,
      message: "Validation Error",
      errors,
    });
    return;
  }

  if (isJsonSyntaxError(err)) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
    return;
  }

  if (
    err instanceof Error &&
    (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError")
  ) {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
    return;
  }

  if (isPgError(err) && err.code) {
    if (err.code === "23505") {
      res.status(409).json({
        success: false,
        message: "Resource already exists",
      });
      return;
    }

    if (err.code === "22P02" || err.code === "23503" || err.code === "23514") {
      res.status(400).json({
        success: false,
        message: "Invalid request data",
      });
      return;
    }
  }

  console.error("Unhandled error:", err);

  res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
}
