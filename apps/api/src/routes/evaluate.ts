import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { assertApiKey } from "../auth.js";
import { evaluateAction } from "../services/evaluator.js";

const schema = z.object({
  agentKey: z.string().min(1).max(120),
  sessionKey: z.string().max(255).optional(),
  runId: z.string().max(150).optional(),
  action: z.string().min(1).max(120),
  tool: z.string().max(150).optional(),
  risk: z.enum(["low", "medium", "high", "critical"]).optional(),
  estimatedCostUsd: z.number().nonnegative().optional(),
  fingerprint: z.string().max(128).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export async function evaluationRoutes(app: FastifyInstance) {
  app.post("/v1/evaluate", { preHandler: assertApiKey }, async (request) => {
    return evaluateAction(schema.parse(request.body));
  });
}
