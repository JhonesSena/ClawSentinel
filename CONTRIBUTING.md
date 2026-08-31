# Contributing to ClawSentinel

Thanks for helping improve ClawSentinel.

## Development principles

- keep enforcement deterministic
- preserve metadata-first privacy defaults
- never add code that stores raw secrets by default
- document schema changes as migrations
- prefer backwards-compatible API changes
- treat audit/event integrity as a first-class concern
- avoid coupling the core database to an unstable third-party internal schema

## Pull requests

1. Create a focused branch.
2. Add or update tests/documentation where relevant.
3. Run type checks and builds.
4. Explain security/privacy impact in the pull request.
5. Keep commits reviewable and scoped.

## Commit style

Conventional Commit style is recommended:

```text
feat: add provider cost catalog
fix: avoid duplicate approval records
docs: document fail-closed policy
security: redact secret-like metadata
```
