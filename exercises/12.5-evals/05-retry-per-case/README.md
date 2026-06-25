# E·05 · Retry per case

**Type:** implementation · **Time:** 25 min

A flaky LLM call should retry **that one case**, not the whole run. Wrap a single case in retry gated
to `LLMError` (reuse the schedule idea from `06.5`).

- `runCaseSafely(runAgent)` retries `runAgent` up to 3 times, but only while the error is `LLMError`.
- A `Refusal` error must NOT be retried.

## Hints

1. `Effect.retry(runAgent, { schedule: Schedule.recurs(3), while: (e) => e._tag === "LLMError" })`.
2. Do NOT wrap `Effect.forEach` in retry — that would rerun the whole dataset.
3. `Refusal` fails immediately (1 run).

## Completion criteria

- [ ] `LLMError` retries to success; `Refusal` fails at 1 run. Tests green.
