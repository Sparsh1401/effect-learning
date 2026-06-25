# S·03 · Gate retries by error tag

**Type:** implementation · **Time:** 20 min

Never retry what can't succeed. Build `retryTransient` that retries **only** `Transient` errors and
fails `Fatal` ones immediately.

- Errors: `{ _tag: "Transient" } | { _tag: "Fatal" }`.
- `retryTransient(effect)` retries up to 5 times, but only while the error is `Transient`.

## Hints

1. Use the `while` option of `Effect.retry`, or `Schedule.whileInput`.
2. `while: (e) => e._tag === "Transient"`.
3. A `Fatal` failure must run the effect exactly once.

## Completion criteria

- [ ] Transient retries to success; Fatal fails immediately (1 run). Tests green.
