# Database model

ClawSentinel uses MySQL as its initial persistent store.

## Main tables

| Table | Responsibility |
|---|---|
| `agents` | logical/business agent catalog |
| `agent_runtime` | OpenClaw provisioning/runtime state |
| `skills` | skill catalog |
| `agent_skills` | agent ↔ skill visibility/assignment |
| `agent_memories` | memory inventory and references |
| `agent_sessions` | sessions known for each agent |
| `agent_bindings` | channel/account routing bindings |
| `agent_events` | operational audit ledger |
| `agent_costs` | token/API cost ledger |
| `agent_budgets` | spend limits by time window |
| `agent_policies` | deterministic allow/deny/approval rules |
| `agent_credentials` | SecretRef metadata only |
| `approvals` | approval workflow |
| `alerts` | security, cost and runtime alerts |
| `runtime_snapshots` | raw reconciliation snapshots |

## Important modeling rule

Do not overload `agents.business_status` with runtime state.

An agent can be business-active but not provisioned in OpenClaw. Runtime state therefore belongs in `agent_runtime`.

## Event retention

Recommended approach:

- keep normalized operational metadata online
- archive old event ledgers by date/agent if volume grows
- optionally checkpoint daily ledger roots to an external immutable store
- keep raw prompts/responses disabled by default

## Migration strategy

The first schema is in `infra/mysql/001_schema.sql`. As the project evolves, use numbered immutable migrations (`002_*.sql`, `003_*.sql`, etc.). Never edit a migration already released in a tagged version.
