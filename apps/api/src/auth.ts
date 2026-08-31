import type { FastifyRequest } from "fastify";
import { timingSafeEqual } from "node:crypto";
import { config } from "./config.js";

function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

export function assertApiKey(request: FastifyRequest): void {
  const raw = request.headers["x-clawsentinel-key"];
  const provided = Array.isArray(raw) ? raw[0] : raw;
  if (!provided || !safeEqual(provided, config.CLAW_SENTINEL_API_KEY)) {
    const err = new Error("unauthorized") as Error & { statusCode?: number };
    err.statusCode = 401;
    throw err;
  }
}
