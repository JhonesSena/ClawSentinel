# Security Policy

## Reporting a vulnerability

Please do not publish an exploitable security issue in a public GitHub issue before a maintainer has had a reasonable opportunity to review it.

Until a dedicated security mailbox is configured, use GitHub's private vulnerability reporting feature for the repository.

## Security principles

ClawSentinel follows these defaults:

1. raw secrets are never stored in application tables
2. telemetry is metadata-first
3. monitored agents should not have direct database mutation access
4. high-risk actions can be fail-closed
5. audit history is append-oriented and hash-linked
6. admin/approval authority should be separate from ingestion authority
7. LLM output is never trusted as an authorization decision

## Production checklist

Before production, replace the MVP dashboard API-key flow with authenticated sessions/RBAC, place services behind TLS, rotate default credentials, isolate MySQL from agent networks, configure backups, rate limits, retention policies, and external signed audit checkpoints.
