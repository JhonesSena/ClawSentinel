# ClawSentinel Architecture

## Design goal

ClawSentinel is a **control plane**, not an AI persona. The central design principle is that observation and enforcement remain deterministic even if every LLM provider is unavailable.

## Layers

```mermaid
flowchart LR
    A[OpenClaw] --> B[Adapter / Hooks]
    B --> C[Evaluation API]
    C --> D[Policy Engine]
    C --> E[Budget Engine]
    C --> F[Circuit Breaker]
    B --> G[Event Ingestion]
    G --> H[Hash-linked Event Ledger]
    G --> I[Cost Ledger]
    D --> J[(MySQL)]
    E --> J
    F --> J
    H --> J
    I --> J
    J --> K[Dashboard]
    J --> L[Optional analytical agent]
```

### 1. Registry

The `agents` table is the business/source-of-truth catalog. It answers **who the agent is**.

### 2. Runtime mirror

`agent_runtime` answers whether that logical agent is an actual OpenClaw agent, which workspace/model it uses, and the current control state.

### 3. Event ledger

Every relevant action is appended to `agent_events`. Each event includes the previous event hash and its own SHA-256 hash. This is tamper-evident, not a replacement for a fully signed external audit store.

### 4. Cost ledger

`agent_costs` is deliberately separate from events so reporting can aggregate provider/model/token buckets efficiently.

### 5. Policy evaluation

A pre-action request includes the agent, action, tool, risk, cost estimate, and normalized fingerprint. The evaluator checks:

1. control mode
2. hard budget threshold
3. repetition/circuit breaker
4. ordered policies
5. default behavior

The result is `allow`, `deny`, or `require_approval`.

### 6. Approval gate

High-risk actions may create a row in `approvals`. The OpenClaw hook should not execute the action until your integration confirms an approved decision.

### 7. CLI reconciliation

Real-time hooks are not the only truth source. Periodically call the OpenClaw CLI to reconcile agents, bindings, and sessions. Store raw snapshots first; normalize them in a version-aware reconciliation worker.

## Trust boundaries

ClawSentinel should be deployed so that monitored agents cannot modify its database schema, delete historical events, or bypass its decision endpoint for protected actions.

For stronger guarantees, separate:

- ingestion credentials
- read-only dashboard credentials
- approval/admin credentials
- database migration credentials

## Why an optional AGCONTROL is not the authority

A conversational agent can answer questions such as "why did AG-CURADOR spend more today?" or "show model fallbacks". It may also request a quarantine operation. However, the actual decision and state transition must be performed by an authenticated deterministic service.
