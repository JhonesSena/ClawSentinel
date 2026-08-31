import type { EvaluationInput, EvaluationResult } from "@clawsentinel/core";
import { db } from "../db.js";
import { config } from "../config.js";

function riskRank(risk: string | undefined): number {
  return ({ low: 1, medium: 2, high: 3, critical: 4 } as Record<string, number>)[risk ?? "low"] ?? 1;
}

function matchPattern(value: string | undefined, pattern: string | null): boolean {
  if (!pattern || pattern === "*") return true;
  if (!value) return false;
  if (pattern.endsWith("*")) return value.startsWith(pattern.slice(0, -1));
  return value === pattern;
}

export async function evaluateAction(input: EvaluationInput): Promise<EvaluationResult> {
  const [agents] = await db.query<any[]>(
    `SELECT a.id, a.agent_key, COALESCE(r.control_mode, 'normal') AS control_mode,
            COALESCE(r.runtime_status, 'not_provisioned') AS runtime_status
       FROM agents a
       LEFT JOIN agent_runtime r ON r.agent_id = a.id
      WHERE a.agent_key = ? LIMIT 1`,
    [input.agentKey],
  );

  if (!agents.length) return { decision: "deny", reason: "unknown_agent" };
  const agent = agents[0];
  const agentId = Number(agent.id);
  const controlMode = agent.control_mode as EvaluationResult["controlMode"];

  if (["blocked", "quarantine"].includes(controlMode ?? "")) {
    return { decision: "deny", reason: `control_mode_${controlMode}`, controlMode };
  }

  const [budgets] = await db.query<any[]>(
    `SELECT id, window_type, limit_usd
       FROM agent_budgets
      WHERE agent_id = ? AND enabled = 1`,
    [agentId],
  );

  for (const budget of budgets) {
    const intervalSql =
      budget.window_type === "hour" ? "1 HOUR" :
      budget.window_type === "day" ? "1 DAY" :
      budget.window_type === "month" ? "1 MONTH" : null;

    if (!intervalSql) continue;

    const [rows] = await db.query<any[]>(
      `SELECT COALESCE(SUM(cost_usd), 0) AS spent
         FROM agent_costs
        WHERE agent_id = ? AND occurred_at >= DATE_SUB(NOW(), INTERVAL ${intervalSql})`,
      [agentId],
    );

    const spent = Number(rows[0]?.spent ?? 0);
    const projected = spent + Number(input.estimatedCostUsd ?? 0);
    const limit = Number(budget.limit_usd);
    const ratio = limit > 0 ? projected / limit : 0;

    if (limit > 0 && ratio >= 1) {
      return {
        decision: "deny",
        reason: "budget_exceeded",
        controlMode,
        budget: { window: budget.window_type, spentUsd: spent, limitUsd: limit, ratio },
      };
    }

    if (limit > 0 && ratio >= 0.95) {
      return {
        decision: "require_approval",
        reason: "budget_near_limit",
        controlMode,
        budget: { window: budget.window_type, spentUsd: spent, limitUsd: limit, ratio },
      };
    }
  }

  if (input.fingerprint && input.sessionKey) {
    const [repeatRows] = await db.query<any[]>(
      `SELECT COUNT(*) AS repetitions
         FROM agent_events
        WHERE agent_id = ?
          AND session_key = ?
          AND fingerprint = ?
          AND occurred_at >= DATE_SUB(NOW(), INTERVAL ? SECOND)`,
      [agentId, input.sessionKey, input.fingerprint, config.CLAW_SENTINEL_REPEAT_WINDOW_SECONDS],
    );

    if (Number(repeatRows[0]?.repetitions ?? 0) >= config.CLAW_SENTINEL_REPEAT_LIMIT) {
      return { decision: "deny", reason: "circuit_breaker_repetition", controlMode };
    }
  }

  const [policies] = await db.query<any[]>(
    `SELECT id, effect, action_pattern, tool_pattern, min_risk
       FROM agent_policies
      WHERE enabled = 1 AND (agent_id IS NULL OR agent_id = ?)
      ORDER BY priority DESC, id ASC`,
    [agentId],
  );

  for (const policy of policies) {
    if (!matchPattern(input.action, policy.action_pattern)) continue;
    if (!matchPattern(input.tool, policy.tool_pattern)) continue;
    if (riskRank(input.risk) < riskRank(policy.min_risk ?? "low")) continue;

    if (policy.effect === "deny") {
      return { decision: "deny", reason: "policy_deny", policyId: policy.id, controlMode };
    }

    if (policy.effect === "approval") {
      const [approval] = await db.execute<any>(
        `INSERT INTO approvals
          (agent_id, session_key, run_id, action, tool, risk_level, status, request_payload)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
        [
          agentId,
          input.sessionKey ?? null,
          input.runId ?? null,
          input.action,
          input.tool ?? null,
          input.risk ?? "low",
          JSON.stringify(input),
        ],
      );
      return {
        decision: "require_approval",
        reason: "policy_approval",
        policyId: policy.id,
        approvalId: Number(approval.insertId),
        controlMode,
      };
    }

    if (policy.effect === "allow") {
      return { decision: "allow", reason: "policy_allow", policyId: policy.id, controlMode };
    }
  }

  if (controlMode === "approval" && riskRank(input.risk) >= riskRank("high")) {
    const [approval] = await db.execute<any>(
      `INSERT INTO approvals
        (agent_id, session_key, run_id, action, tool, risk_level, status, request_payload)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [
        agentId,
        input.sessionKey ?? null,
        input.runId ?? null,
        input.action,
        input.tool ?? null,
        input.risk ?? "low",
        JSON.stringify(input),
      ],
    );
    return {
      decision: "require_approval",
      reason: "control_mode_approval",
      approvalId: Number(approval.insertId),
      controlMode,
    };
  }

  return { decision: "allow", reason: "default_allow", controlMode };
}
