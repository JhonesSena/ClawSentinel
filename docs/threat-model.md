# Threat model

## Assets

ClawSentinel protects operational history, cost/budget state, policy decisions, approval history, agent inventory, SecretRef metadata, and control state.

## Main threats

### Monitored agent tampers with its own history

Mitigation: separate database credentials, no direct write/delete access for the agent, hash-linked append events, and optional external daily checkpoints.

### Agent bypasses the policy endpoint

Mitigation: enforcement must live in the actual OpenClaw tool hook or infrastructure boundary. A dashboard-only rule is not enforcement.

### Secret leakage through telemetry

Mitigation: metadata-only default, never persist raw credentials, redact tool arguments, store SecretRef identifiers rather than values.

### Dashboard key theft

The MVP stores the local API key in browser localStorage for convenience. For production, replace this with an authenticated backend session, RBAC, secure cookies, and separate read/admin identities.

### DoS through event volume

Mitigation: request size limits, rate limiting, batching, retention, queueing, and sampling for low-value events in future releases.

### Hash ledger misconception

Hash chaining is tamper-evident only if a trusted copy/checkpoint of a previous hash exists. A database administrator capable of rewriting all rows could recompute the chain. Production deployments should periodically sign or externally checkpoint the ledger root.

## Infrastructure visibility

An OpenClaw hook can observe `exec("python script.py")` but cannot automatically prove every filesystem/network/process side effect caused inside the script. Full "everything the agent does" governance requires a second infrastructure layer such as container isolation, filesystem auditing, egress control, process telemetry, and database audit logs.
