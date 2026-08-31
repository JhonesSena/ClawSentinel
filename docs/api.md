# API notes

## Authentication

All `/v1/*` routes require:

```http
x-clawsentinel-key: <your key>
```

The MVP uses one shared API key. Production deployments should evolve to scoped credentials and RBAC.

## Event ingestion

`POST /v1/events`

```json
{
  "agentKey": "ag-curador",
  "sessionKey": "telegram:123",
  "eventType": "llm_call",
  "provider": "openai",
  "model": "example-model",
  "inputTokens": 1200,
  "outputTokens": 180,
  "cacheReadTokens": 500,
  "costUsd": 0.0123
}
```

## Pre-action evaluation

`POST /v1/evaluate`

```json
{
  "agentKey": "ag-curador",
  "sessionKey": "telegram:123",
  "action": "tool_call",
  "tool": "exec",
  "risk": "high",
  "fingerprint": "sha256-normalized-action"
}
```

Possible responses:

```json
{ "decision": "allow", "reason": "default_allow" }
```

```json
{ "decision": "deny", "reason": "budget_exceeded" }
```

```json
{
  "decision": "require_approval",
  "reason": "policy_approval",
  "approvalId": 42
}
```
