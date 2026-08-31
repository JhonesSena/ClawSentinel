<div align="center">

# 🛡️ ClawSentinel

### Control plane, observability, cost governance and safety for OpenClaw agents.

**Built by [JhonesSena](https://github.com/JhonesSena)**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Status](https://img.shields.io/badge/status-alpha-orange.svg)](#project-status)
[![OpenClaw](https://img.shields.io/badge/OpenClaw-observability-6f42c1.svg)](#openclaw-integration)
[![Made by JhonesSena](https://img.shields.io/badge/made%20by-JhonesSena-111111.svg)](https://github.com/JhonesSena)

![ClawSentinel](img/ii.jpg)

**Know who did what, when, with which model/tool, how much it cost, and whether it should have been allowed.**

[Português (Brasil)](README.pt-BR.md) · [Architecture](docs/architecture.md) · [Existing DB integration](docs/integration-existing-database.md) · [Security](SECURITY.md) · [Roadmap](ROADMAP.md)

</div>

---

## What is ClawSentinel?

ClawSentinel is an open-source **control plane for OpenClaw agents**. It separates the business catalog of agents from the real OpenClaw runtime and adds a deterministic governance layer for:

| Area | What ClawSentinel answers |
|---|---|
| Runtime | Is this agent really provisioned and online? |
| Models | Which model was configured, and which one actually ran? |
| Costs | How many tokens and USD did this agent/session/run consume? |
| Skills | Which skills are available and which were actually used? |
| Memory | Which memory sources exist and when were they read or written? |
| Tools | Which tools, shell commands, web calls, or external actions ran? |
| Sessions | What happened during each session and execution? |
| Security | Which actions were allowed, denied, or sent for approval? |
| Credentials | Which SecretRefs were available or referenced, without storing secrets? |
| Audit | Can we reconstruct an agent's full operational timeline? |

> ClawSentinel is **not another AI agent**. The monitoring, budget checks, policy decisions, audit logging, and circuit breaking are deterministic code and do not need an LLM.

---

## Core objective

ClawSentinel exists to make autonomous agents **observable, accountable, budget-aware, and controllable**.

```text
OpenClaw
   │
   ▼
ClawSentinel Adapter / Hooks
   │
   ├──► Policy Engine ───► allow / deny / approval
   ├──► Cost Engine ─────► tokens / USD / budget
   ├──► Circuit Breaker ─► loops / anomalies / runaway spend
   └──► Event Ledger ────► immutable-style audit trail
                            │
                            ▼
                         MySQL
                            │
                            ▼
                        Dashboard
```

---

## Architecture

```mermaid
flowchart TB
    U[Operator / Admin] --> D[ClawSentinel Dashboard]
    D --> API[ClawSentinel API]

    OC[OpenClaw Runtime] --> AD[OpenClaw Adapter]
    AD --> PE[Policy Engine]
    AD --> CE[Cost Engine]
    AD --> CB[Circuit Breaker]
    AD --> EL[Event Ledger]

    PE --> API
    CE --> API
    CB --> API
    EL --> API

    API --> DB[(MySQL)]
    API --> AL[Alerts / Approvals]

    AG[Optional AGCONTROL assistant] --> API
```

The design intentionally separates **observation** from **enforcement**. An AI assistant may explain data, but it does not become the authority that decides whether a sensitive action should execute.

More detail: [docs/architecture.md](docs/architecture.md)

---

## Main capabilities

### Agent Registry
Tracks the logical agent and its runtime counterpart independently. An agent may be active in your business architecture while still being `not_provisioned` in OpenClaw.

### Runtime Reconciliation
Stores OpenClaw agent IDs, workspaces, bindings, configured model, effective model, heartbeat state, sync status, and runtime health.

### Event Ledger
Every important action becomes an event: model resolution, fallback, tool call, memory read/write, subagent spawn, message send, security decision, approval, budget warning, and more.

Events are linked using `prev_hash` + `event_hash`, creating a tamper-evident append-only style ledger.

### Cost & Token Tracking
Tracks input, output, cache read, cache write, external API category, model/provider, and estimated or authoritative USD cost.

### Policy Engine
Evaluates actions before execution and returns one of:

```text
ALLOW
DENY
REQUIRE_APPROVAL
```

### Circuit Breaker
Protects against repetitive tool calls, runaway sessions, abnormal cost velocity, repeated failures, excessive subagent fan-out, and other unhealthy behavior.

### Memory Inventory
Tracks memory sources and metadata without requiring ClawSentinel to copy every memory body into its own database.

### SecretRef Governance
Stores references and audit metadata only. **Raw API keys and secret values do not belong in the ClawSentinel database.**

---

## Agent state model

ClawSentinel intentionally avoids a single ambiguous `status` field.

```text
Business status:  active | paused | inactive
Provisioned:      true | false
Runtime status:   not_provisioned | online | offline | error | quarantined | blocked
Control mode:     normal | watch | restricted | approval | quarantine | blocked
```

Example:

```text
AGHUMA
  business_status = active
  provisioned      = false
  runtime_status   = not_provisioned
```

This is valid: the agent exists in the architecture but is not yet an isolated OpenClaw runtime agent.

---

## Repository structure

```text
ClawSentinel/
├── apps/
│   ├── api/                    # HTTP API + ingestion + enforcement endpoints
│   └── dashboard/              # lightweight operational dashboard
├── packages/
│   ├── core/                   # shared types and contracts
│   └── openclaw-adapter/       # SDK/client used by OpenClaw hooks
├── infra/
│   └── mysql/                  # schema + initial data
├── scripts/
│   └── sync-openclaw.mjs       # reconciliation via OpenClaw CLI
├── examples/
│   └── openclaw-hooks.example.ts
├── docs/
│   ├── architecture.md
│   ├── database.md
│   ├── openclaw-integration.md
│   └── threat-model.md
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Quick start

### 1. Clone

```bash
git clone https://github.com/JhonesSena/ClawSentinel.git
cd ClawSentinel
```

### 2. Configure

```bash
cp .env.example .env
```

Change at least:

```env
CLAW_SENTINEL_API_KEY=change-me-now
MYSQL_ROOT_PASSWORD=change-root-password
MYSQL_PASSWORD=change-app-password
```

### 3. Start

```bash
docker compose up --build
```

Then open:

```text
Dashboard: http://localhost:8088
API:       http://localhost:8080
Health:    http://localhost:8080/health
```

---

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | health check |
| `GET` | `/v1/agents` | list registered agents + runtime state |
| `GET` | `/v1/agents/:agentKey/overview` | agent operational summary |
| `POST` | `/v1/events` | append an audited event |
| `POST` | `/v1/evaluate` | pre-action policy/budget/circuit-breaker decision |
| `POST` | `/v1/snapshots/openclaw` | store runtime reconciliation snapshots |
| `GET` | `/v1/events?agentKey=...` | retrieve event timeline |
| `GET` | `/v1/approvals` | pending approvals |
| `POST` | `/v1/approvals/:id/decision` | approve or reject a gated action |

All `/v1/*` endpoints require `x-clawsentinel-key` by default.

---

## OpenClaw integration

There are two integration layers:

1. **Runtime hooks** for near-real-time events and pre-action decisions.
2. **CLI reconciliation** for agents, bindings, sessions, and runtime inventory.

Run a manual reconciliation:

```bash
CLAW_SENTINEL_API_URL=http://localhost:8080 \
CLAW_SENTINEL_API_KEY=change-me-now \
node scripts/sync-openclaw.mjs
```

The adapter package exposes a small client:

```ts
import { ClawSentinelClient } from "@clawsentinel/openclaw-adapter";

const sentinel = new ClawSentinelClient({
  baseUrl: process.env.CLAW_SENTINEL_API_URL!,
  apiKey: process.env.CLAW_SENTINEL_API_KEY!,
});

const decision = await sentinel.evaluate({
  agentKey: "ag-curador",
  action: "tool_call",
  tool: "exec",
  risk: "high",
  sessionKey: "telegram:123",
});

if (decision.decision !== "allow") {
  // block or request approval in your OpenClaw hook
}
```

See [docs/openclaw-integration.md](docs/openclaw-integration.md) and [examples/openclaw-hooks.example.ts](examples/openclaw-hooks.example.ts).

---

## Cost governance

A budget can be defined per agent and per time window.

```text
AG-CURADOR
  session: $1.00
  hour:    $3.00
  day:     $8.00
  month:   $80.00
```

Typical response strategy:

| Usage | Action |
|---:|---|
| 70% | warning |
| 85% | operator alert |
| 90% | restrict expensive actions |
| 95% | require approval |
| 100% | block new billable actions |

Budgets are enforced by code. Asking an LLM to "watch the budget" is not considered enforcement.

---

## Privacy and security defaults

ClawSentinel is designed around **metadata-first telemetry**.

By default, you should record:

- event type
- agent/session/run identifiers
- tool name
- model/provider
- token buckets
- duration
- cost
- decision
- normalized fingerprints
- references to secrets or memory

Avoid logging full prompts, model responses, raw tool arguments, credentials, tokens, or personal data unless you have a deliberate reason and an explicit retention policy.

See [SECURITY.md](SECURITY.md) and [docs/threat-model.md](docs/threat-model.md).

---

## Project status

**Alpha / architecture-first foundation.**

The repository provides a production-oriented base: schema, API boundaries, event ledger, policy/budget evaluation flow, OpenClaw adapter client, dashboard shell, Docker environment, CI, security guidance, and integration examples.

Before a real production rollout, validate the exact OpenClaw hook API available in your installed version and wire the example hook adapter to those concrete interfaces.

---

## Roadmap

See [ROADMAP.md](ROADMAP.md).

Priority areas include real-time streaming, approval UX, provider price catalogs, richer anomaly detection, role-based access control, notification channels, OpenTelemetry export, and signed audit checkpoints.

---

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

---

## License

MIT License — see [LICENSE](LICENSE).

---

<div align="center">

### Built by JhonesSena

**ClawSentinel — Observe. Govern. Protect.**

_Not affiliated with or endorsed by OpenClaw. OpenClaw is referenced only as the runtime integration target._

</div>
