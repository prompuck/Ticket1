import type { RequestHandler } from "express";

export function logger(): RequestHandler {
  return (req, res, next) => {
    const startedAt = performance.now();

    res.on("finish", () => {
      const ms = (performance.now() - startedAt).toFixed(1);
      console.log(`[api] ${res.statusCode} ${req.method} ${req.originalUrl} ${ms}ms`);
    });

    next();
  };
}
