# OpenClaw integration

ClawSentinel expects two complementary integration paths.

## 1. Runtime hooks

Wire the ClawSentinel adapter to the OpenClaw hook surfaces available in your installed version.

Conceptual mapping:

| OpenClaw lifecycle | ClawSentinel behavior |
|---|---|
| before agent run | validate agent/control state/budget |
| before model resolution | record configured model and optional budget policy |
| after model call | record effective model, tokens, cache and cost |
| before tool call | call `/v1/evaluate`; block or request approval |
| after tool call | record outcome, duration, normalized fingerprint |
| message received/sent | record metadata-only message events |
| session start/end | maintain session inventory |
| subagent spawn/end | record parent/child lifecycle |
| memory access | record memory reference and access type |

The exact OpenClaw hook names/signatures can evolve. `examples/openclaw-hooks.example.ts` intentionally avoids claiming an SDK signature that may differ from your installed version.

## 2. Reconciliation

Run:

```bash
node scripts/sync-openclaw.mjs
```

The script calls these CLI surfaces where available:

```bash
openclaw agents list --json
openclaw agents bindings --json
openclaw sessions --all-agents --json
```

It sends the result as a version-agnostic raw snapshot to ClawSentinel.

A later worker can normalize each known OpenClaw version into `agent_runtime`, `agent_bindings`, and `agent_sessions` without losing the original source payload.

## Fail-open vs fail-closed

Choose explicitly per tool/action.

- Safe/read-only telemetry may fail open if ClawSentinel is temporarily unavailable.
- Dangerous tools, production deploys, destructive DB actions, or high-risk shell access should normally fail closed.

Do not hide this behavior inside the adapter. Make it part of deployment policy.
