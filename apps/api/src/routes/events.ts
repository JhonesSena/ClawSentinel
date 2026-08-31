import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { assertApiKey } from "../auth.js";
import { db } from "../db.js";
import { appendEvent } from "../services/ledger.js";

const eventSchema = z.object({
  eventId: z.string().uuid().optional(),
  agentKey: z.string().min(1).max(120),
  sessionKey: z.string().max(255).optional(),
  runId: z.string().max(150).optional(),
  eventType: z.string().min(1).max(80),
  status: z.string().max(30).optional(),
  risk: z.enum(["low", "medium", "high", "critical"]).optional(),
  provider: z.string().max(100).optional(),
  model: z.string().max(255).optional(),
  tool: z.string().max(150).optional(),
  durationMs: z.number().int().nonnegative().optional(),
  costUsd: z.number().nonnegative().optional(),
  inputTokens: z.number().int().nonnegative().optional(),
  outputTokens: z.number().int().nonnegative().optional(),
  cacheReadTokens: z.number().int().nonnegative().optional(),
  cacheWriteTokens: z.number().int().nonnegative().optional(),
  metadata: z.record(z.unknown()).optional(),
  fingerprint: z.string().max(128).optional(),
  occurredAt: z.string().datetime().optional(),
});

export async function eventRoutes(app: FastifyInstance) {
  app.post("/v1/events", { preHandler: assertApiKey }, async (request, reply) => {
    const input = eventSchema.parse(request.body);
    const result = await appendEvent(input);
    return reply.code(201).send(result);
  });

  app.get("/v1/events", { preHandler: assertApiKey }, async (request) => {
    const query = z.object({
      agentKey: z.string().optional(),
      limit: z.coerce.number().int().min(1).max(500).default(100),
    }).parse(request.query);

    const params: unknown[] = [];
    let where = "";
    if (query.agentKey) {
      where = "WHERE a.agent_key = ?";
      params.push(query.agentKey);
    }
    params.push(query.limit);

    const [rows] = await db.query(
      `SELECT e.id, e.event_uuid, a.agent_key, e.session_key, e.run_id,
              e.event_type, e.status, e.risk_level, e.provider, e.model,
              e.tool, e.duration_ms, e.cost_usd, e.event_hash, e.occurred_at
         FROM agent_events e
         JOIN agents a ON a.id = e.agent_id
         ${where}
        ORDER BY e.id DESC
        LIMIT ?`,
      params,
    );
    return rows;
  });
}
