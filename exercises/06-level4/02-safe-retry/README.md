# L4·02 · Safe retry

🎯 Retry transient infrastructure failures, but never retry authorization or quota failures.

🛠️ **Do:** add a retry predicate so only `StorageTransient` is retried.

💯 **Stretch:** assert a permanent error makes exactly one call.

## Hints

1. Use `Effect.retry(effect, { times, while })`.
2. Check the tagged error via `e._tag`.
3. `Unauthorized` and `QuotaExceeded` are expected failures, not transient infrastructure.
4. Keep the original error channel intact.

## 🏁 Gate

- [ ] Flaky transient upload eventually succeeds.
- [ ] Unauthorized fails after one attempt.
