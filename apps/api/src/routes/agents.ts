import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { assertApiKey } from "../auth.js";
import { db } from "../db.js";

export async function agentRoutes(app: FastifyInstance) {
  app.get("/v1/agents", { preHandler: assertApiKey }, async () => {
    const [rows] = await db.query(
      `SELECT a.agent_key, a.name, a.function_name, a.agent_type, a.business_status,
              r.openclaw_id, r.provisioned, r.default_agent, r.workspace,
              r.configured_model, r.effective_model, r.heartbeat_enabled,
              COALESCE(r.runtime_status, 'not_provisioned') AS runtime_status,
              COALESCE(r.control_mode, 'normal') AS control_mode,
              r.last_sync_at
         FROM agents a
         LEFT JOIN agent_runtime r ON r.agent_id = a.id
        ORDER BY a.name ASC`,
    );
    return rows;
  });

  app.get("/v1/agents/:agentKey/overview", { preHandler: assertApiKey }, async (request, reply) => {
    const { agentKey } = z.object({ agentKey: z.string() }).parse(request.params);

    const [agents] = await db.query<any[]>(
      `SELECT a.id, a.agent_key, a.name, a.function_name, a.agent_type, a.business_status,
              r.openclaw_id, r.provisioned, r.default_agent, r.workspace,
              r.configured_model, r.effective_model, r.heartbeat_enabled,
              COALESCE(r.runtime_status, 'not_provisioned') AS runtime_status,
              COALESCE(r.control_mode, 'normal') AS control_mode,
              r.last_sync_at
         FROM agents a
         LEFT JOIN agent_runtime r ON r.agent_id = a.id
        WHERE a.agent_key = ? LIMIT 1`,
      [agentKey],
    );

    if (!agents.length) return reply.code(404).send({ error: "agent_not_found" });
    const agent = agents[0];

    const [cost] = await db.query<any[]>(
      `SELECT
          COALESCE(SUM(CASE WHEN occurred_at >= CURDATE() THEN cost_usd END), 0) AS cost_today,
          COALESCE(SUM(CASE WHEN occurred_at >= DATE_FORMAT(NOW(), '%Y-%m-01') THEN cost_usd END), 0) AS cost_month,
          COALESCE(SUM(CASE WHEN occurred_at >= CURDATE() THEN input_tokens END), 0) AS input_today,
          COALESCE(SUM(CASE WHEN occurred_at >= CURDATE() THEN output_tokens END), 0) AS output_today,
          COALESCE(SUM(CASE WHEN occurred_at >= CURDATE() THEN cache_read_tokens END), 0) AS cache_read_today,
          COALESCE(SUM(CASE WHEN occurred_at >= CURDATE() THEN cache_write_tokens END), 0) AS cache_write_today
       FROM agent_costs WHERE agent_id = ?`,
      [agent.id],
    );

    const [counts] = await db.query<any[]>(
      `SELECT
          (SELECT COUNT(*) FROM agent_sessions WHERE agent_id = ?) AS sessions,
          (SELECT COUNT(*) FROM agent_skills WHERE agent_id = ? AND enabled = 1) AS skills,
          (SELECT COUNT(*) FROM agent_memories WHERE agent_id = ? AND active = 1) AS memories,
          (SELECT COUNT(*) FROM alerts WHERE agent_id = ? AND status = 'open') AS alerts,
          (SELECT COUNT(*) FROM approvals WHERE agent_id = ? AND status = 'pending') AS approvals`,
      [agent.id, agent.id, agent.id, agent.id, agent.id],
    );

    const [budget] = await db.query<any[]>(
      `SELECT window_type, limit_usd FROM agent_budgets
        WHERE agent_id = ? AND enabled = 1 ORDER BY FIELD(window_type, 'month','day','hour','session') LIMIT 1`,
      [agent.id],
    );

    return {
      agent,
      cost: cost[0],
      counts: counts[0],
      budget: budget[0] ?? null,
    };
  });
}
