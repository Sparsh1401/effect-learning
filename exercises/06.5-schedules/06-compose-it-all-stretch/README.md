# S·06 · Compose it all 💯 (stretch)

**Type:** implementation · **Time:** 30 min

Combine everything into one production policy: exponential backoff + jitter, gated to transient
errors, capped at `maxRetries`.

- `transientBackoff(maxRetries)` = `Schedule.exponential("1 millis")` |> `jittered` |>
  `compose(Schedule.recurs(maxRetries))`.
- `runResilient(effect, maxRetries)` retries with that schedule, only while the error is `Transient`.

Behavior: always-`Transient` runs exactly `maxRetries + 1` times; `Fatal` runs once.

## Hints

1. Build the schedule, then `Effect.retry(effect, { schedule, while })`.
2. `while: (e) => e._tag === "Transient"`.
3. The `compose(recurs(n))` cap and the `while` gate are independent guards — you need both.

## Completion criteria

- [ ] Transient exhausts at `maxRetries + 1` runs; Fatal stops at 1. Tests green.
