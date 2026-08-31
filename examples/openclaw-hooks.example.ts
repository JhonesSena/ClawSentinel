/**
 * ClawSentinel OpenClaw hook wiring example.
 *
 * IMPORTANT:
 * This file documents the intended integration boundary. The exact hook registration
 * names/signatures must be adapted to the OpenClaw version installed in your environment.
 * Keep this file outside the build so the repository never pretends a guessed SDK API is real.
 */
import { createHash } from "node:crypto";
import { ClawSentinelClient } from "@clawsentinel/openclaw-adapter";

const sentinel = new ClawSentinelClient({
  baseUrl: process.env.CLAW_SENTINEL_API_URL!,
  apiKey: process.env.CLAW_SENTINEL_API_KEY!,
});

function fingerprint(tool: string, args: unknown) {
  return createHash("sha256")
    .update(JSON.stringify({ tool, args }))
    .digest("hex");
}

// Map this function to your OpenClaw before_tool_call equivalent.
export async function beforeToolCall(ctx: {
  agentId: string;
  sessionKey?: string;
  runId?: string;
  tool: string;
  args: unknown;
  risk?: "low" | "medium" | "high" | "critical";
}) {
  const fp = fingerprint(ctx.tool, ctx.args);

  const decision = await sentinel.evaluate({
    agentKey: ctx.agentId,
    sessionKey: ctx.sessionKey,
    runId: ctx.runId,
    action: "tool_call",
    tool: ctx.tool,
    risk: ctx.risk ?? "low",
    fingerprint: fp,
  });

  await sentinel.record({
    agentKey: ctx.agentId,
    sessionKey: ctx.sessionKey,
    runId: ctx.runId,
    eventType: "policy_decision",
    tool: ctx.tool,
    risk: ctx.risk ?? "low",
    fingerprint: fp,
    metadata: {
      decision: decision.decision,
      reason: decision.reason,
      // Deliberately do not log raw args by default.
    },
  });

  return decision;
}

// Map this function to your OpenClaw after_model_call / usage equivalent.
export async function afterModelCall(ctx: {
  agentId: string;
  sessionKey?: string;
  runId?: string;
  provider?: string;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  costUsd?: number;
  durationMs?: number;
}) {
  await sentinel.record({
    agentKey: ctx.agentId,
    sessionKey: ctx.sessionKey,
    runId: ctx.runId,
    eventType: "llm_call",
    provider: ctx.provider,
    model: ctx.model,
    inputTokens: ctx.inputTokens,
    outputTokens: ctx.outputTokens,
    cacheReadTokens: ctx.cacheReadTokens,
    cacheWriteTokens: ctx.cacheWriteTokens,
    costUsd: ctx.costUsd,
    durationMs: ctx.durationMs,
  });
}
