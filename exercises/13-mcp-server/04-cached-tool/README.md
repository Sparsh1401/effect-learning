# MCP·04 · Cached tool

🎯 Cache expensive tool results, but let failures expire quickly so transient errors do not poison the cache.

🛠️ **Do:** cache successes with `successTtlMs` and failures with `failureTtlMs`.

💯 **Stretch:** prove a failure is reused inside its short TTL and retried after expiry.

## Hints

1. Store cache entries in a `Ref<HashMap>`.
2. A cache entry can hold either a value or a typed error.
3. Pick expiry based on success vs failure.
4. Re-run work when `nowMs >= expiresAt`.

## 🏁 Gate

- [ ] Failure is cached briefly.
- [ ] After failure TTL, work runs again and can succeed.
