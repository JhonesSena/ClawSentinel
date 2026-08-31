# ClawSentinel Roadmap

## v0.1 — Foundation

- [x] agent registry + runtime separation
- [x] MySQL schema
- [x] hash-linked event ledger
- [x] token and cost ledger
- [x] deterministic policy evaluation
- [x] budget gates
- [x] repetition circuit breaker
- [x] approval records
- [x] OpenClaw adapter client
- [x] CLI snapshot collection
- [x] dashboard shell
- [x] Docker Compose development stack
- [x] security and architecture docs

## v0.2 — Runtime integration

- [ ] version-aware OpenClaw hook adapter
- [ ] snapshot normalization worker
- [ ] bindings/session reconciliation
- [ ] skill and memory discovery
- [ ] model configured-vs-effective drift alerts
- [ ] Telegram/Discord/Webhook notifications

## v0.3 — Governance

- [ ] RBAC
- [ ] signed approval workflow
- [ ] policy UI/editor
- [ ] per-tool fail-open/fail-closed policy
- [ ] price catalog with effective dates
- [ ] cost anomaly baselines
- [ ] signed daily ledger checkpoints

## v0.4 — Scale

- [ ] PostgreSQL support
- [ ] event queue / streaming ingestion
- [ ] OpenTelemetry export
- [ ] multi-tenant workspaces
- [ ] pluggable alert destinations
- [ ] long-term cold storage
- [ ] agent topology and parent/child visualization

## Future

- infrastructure-level egress/process/filesystem telemetry
- policy-as-code bundles
- compliance reports
- automated model downgrade under budget pressure
- optional analytical AGCONTROL assistant with read-only access
