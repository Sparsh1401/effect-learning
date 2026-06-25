# L4·05 · Dead-letter queue

🎯 A job that exhausts retry policy must be recorded for operator inspection instead of disappearing.

🛠️ **Do:** retry transient errors, then append the final failure tag to the DLQ.

💯 **Stretch:** preserve enough failure data to replay or alert later.

## Hints

1. Keep the DLQ as `Ref<ReadonlyArray<DeadLetterEntry>>`.
2. Use `Effect.retry(..., { times, while })`.
3. `Effect.catchAll` sees the final failure after retries are exhausted.
4. Return the original failure after recording the DLQ entry.

## 🏁 Gate

- [ ] Exhausted transient job is in the DLQ with its final tag.
