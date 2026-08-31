export type RiskLevel = "low" | "medium" | "high" | "critical";
export type ControlMode = "normal" | "watch" | "restricted" | "approval" | "quarantine" | "blocked";
export type RuntimeStatus = "not_provisioned" | "online" | "offline" | "error" | "quarantined" | "blocked";
export type Decision = "allow" | "deny" | "require_approval";

export type EventType =
  | "agent_started"
  | "agent_finished"
  | "model_selected"
  | "model_fallback"
  | "llm_call"
  | "tool_call"
  | "tool_result"
  | "exec_requested"
  | "exec_approved"
  | "exec_blocked"
  | "memory_read"
  | "memory_write"
  | "skill_used"
  | "message_received"
  | "message_sent"
  | "subagent_spawned"
  | "subagent_finished"
  | "budget_warning"
  | "budget_block"
  | "security_alert"
  | "credential_used"
  | "heartbeat"
  | "compaction"
  | "policy_decision"
  | "runtime_snapshot";

export interface SentinelEventInput {
  eventId?: string;
  agentKey: string;
  sessionKey?: string;
  runId?: string;
  eventType: EventType | string;
  status?: string;
  risk?: RiskLevel;
  provider?: string;
  model?: string;
  tool?: string;
  durationMs?: number;
  costUsd?: number;
  inputTokens?: number;
  outputTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  metadata?: Record<string, unknown>;
  fingerprint?: string;
  occurredAt?: string;
}

export interface EvaluationInput {
  agentKey: string;
  sessionKey?: string;
  runId?: string;
  action: string;
  tool?: string;
  risk?: RiskLevel;
  estimatedCostUsd?: number;
  fingerprint?: string;
  metadata?: Record<string, unknown>;
}

export interface EvaluationResult {
  decision: Decision;
  reason: string;
  policyId?: number;
  approvalId?: number;
  controlMode?: ControlMode;
  budget?: {
    window: string;
    spentUsd: number;
    limitUsd: number;
    ratio: number;
  };
}
