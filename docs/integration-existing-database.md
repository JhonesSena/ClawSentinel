# Integrating an existing agent catalog

ClawSentinel should remain deployable as an independent module. If your current product already has an `agentes` table, do **not** force the ClawSentinel schema into that application database.

Recommended boundary:

```text
Existing Product DB                 ClawSentinel DB
-------------------                 ----------------
agentes.id            <--------->   agents.external_ref
agentes.nome                        agents.name
agentes.funcao                      agents.function_name
agentes.tipo                        agents.agent_type
agentes.status                      agents.business_status
                                     |
                                     +-- agent_runtime
                                     +-- agent_events
                                     +-- agent_costs
                                     +-- agent_memories
                                     +-- agent_skills
                                     +-- policies / budgets / approvals
```

The integration can be done through a small sync job or API. `external_ref` is intentionally a string so it can hold an integer ID, UUID, or another stable identifier from the source system.

## Why keep the databases separate?

- ClawSentinel can be open-sourced and deployed independently.
- Your business application keeps ownership of its domain model.
- Operational telemetry can scale and retain data differently from business records.
- A security incident in an agent runtime does not require giving that runtime credentials to your main product database.
- Future users can connect ClawSentinel to other products without adopting your original schema.

## Ownership rule

The existing product owns **what the agent is** in the business domain.

ClawSentinel owns **what the agent is doing** operationally.
