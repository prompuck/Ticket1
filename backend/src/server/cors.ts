import type { RequestHandler } from "express";

// อนุญาตเฉพาะ origin ของ frontend และตอบ preflight (OPTIONS) ให้จบในตัว
export function cors(allowedOrigin: string): RequestHandler {
  return (req, res, next) => {
    if (req.headers.origin === allowedOrigin) {
      res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
      res.setHeader("Access-Control-Max-Age", "86400");
      res.setHeader("Vary", "Origin");
    }

    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }

    next();
  };
}
