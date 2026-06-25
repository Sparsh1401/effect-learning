# S·02 · Exponential backoff with jitter

**Type:** implementation · **Time:** 25 min

Build the canonical production retry policy and apply it. The policy: exponential backoff, jittered,
capped at 5 retries.

- `policy` = `Schedule.exponential("1 millis")` piped through `Schedule.jittered` and
  `Schedule.compose(Schedule.recurs(5))`.
- `withRetry(effect)` retries `effect` using `policy`.

A flaky effect that fails 3 times then succeeds must end up succeeding (4th run).

## Hints

1. Build the schedule with `.pipe(Schedule.jittered, Schedule.compose(Schedule.recurs(5)))`.
2. `Effect.retry(effect, { schedule: policy })`.
3. Tiny base delay ("1 millis") keeps the test fast; jitter doesn't change the run count.

## Completion criteria

- [ ] `policy` caps at 5 retries; `withRetry` retries until success. Tests green.
