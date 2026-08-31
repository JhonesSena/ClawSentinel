import { createHash, randomUUID } from "node:crypto";
import { db } from "../db.js";
import type { SentinelEventInput } from "@clawsentinel/core";

function stable(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj).sort().map((k) => `${JSON.stringify(k)}:${stable(obj[k])}`).join(",")}}`;
}

export async function appendEvent(event: SentinelEventInput) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [agents] = await conn.query<any[]>(
      "SELECT id FROM agents WHERE agent_key = ? LIMIT 1 FOR UPDATE",
      [event.agentKey],
    );

    if (!agents.length) {
      const error = new Error(`unknown agent: ${event.agentKey}`) as Error & { statusCode?: number };
      error.statusCode = 404;
      throw error;
    }

    const agentId = Number(agents[0].id);
    const [last] = await conn.query<any[]>(
      "SELECT event_hash FROM agent_events WHERE agent_id = ? ORDER BY id DESC LIMIT 1 FOR UPDATE",
      [agentId],
    );

    const eventId = event.eventId ?? randomUUID();
    const prevHash = last[0]?.event_hash ?? null;
    const occurredAt = event.occurredAt ?? new Date().toISOString();
    const payload = {
      eventId,
      agentId,
      agentKey: event.agentKey,
      sessionKey: event.sessionKey ?? null,
      runId: event.runId ?? null,
      eventType: event.eventType,
      status: event.status ?? null,
      risk: event.risk ?? "low",
      provider: event.provider ?? null,
      model: event.model ?? null,
      tool: event.tool ?? null,
      durationMs: event.durationMs ?? null,
      costUsd: event.costUsd ?? 0,
      fingerprint: event.fingerprint ?? null,
      metadata: event.metadata ?? {},
      occurredAt,
      prevHash,
    };

    const eventHash = createHash("sha256").update(stable(payload)).digest("hex");

    const [result] = await conn.execute<any>(
      `INSERT INTO agent_events
        (event_uuid, agent_id, session_key, run_id, event_type, status, risk_level,
         provider, model, tool, duration_ms, cost_usd, fingerprint, metadata,
         prev_hash, event_hash, occurred_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        eventId,
        agentId,
        event.sessionKey ?? null,
        event.runId ?? null,
        event.eventType,
        event.status ?? null,
        event.risk ?? "low",
        event.provider ?? null,
        event.model ?? null,
        event.tool ?? null,
        event.durationMs ?? null,
        event.costUsd ?? 0,
        event.fingerprint ?? null,
        JSON.stringify(event.metadata ?? {}),
        prevHash,
        eventHash,
        occurredAt.replace("T", " ").replace("Z", "").slice(0, 26),
      ],
    );

    const rowId = Number(result.insertId);

    if (
      (event.inputTokens ?? 0) > 0 ||
      (event.outputTokens ?? 0) > 0 ||
      (event.cacheReadTokens ?? 0) > 0 ||
      (event.cacheWriteTokens ?? 0) > 0 ||
      (event.costUsd ?? 0) > 0
    ) {
      await conn.execute(
        `INSERT INTO agent_costs
          (agent_id, event_id, session_key, category, provider, model,
           input_tokens, output_tokens, cache_read_tokens, cache_write_tokens,
           cost_usd, cost_source, occurred_at)
         VALUES (?, ?, ?, 'llm', ?, ?, ?, ?, ?, ?, ?, 'reported', ?)`,
        [
          agentId,
          rowId,
          event.sessionKey ?? null,
          event.provider ?? null,
          event.model ?? null,
          event.inputTokens ?? 0,
          event.outputTokens ?? 0,
          event.cacheReadTokens ?? 0,
          event.cacheWriteTokens ?? 0,
          event.costUsd ?? 0,
          occurredAt.replace("T", " ").replace("Z", "").slice(0, 26),
        ],
      );
    }

    await conn.commit();
    return { id: rowId, eventId, hash: eventHash };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
