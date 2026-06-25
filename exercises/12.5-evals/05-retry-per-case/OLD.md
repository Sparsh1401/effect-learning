# OLD.md — Retry per case

Read this before `exercise.ts`. Retry one flaky case, gated to `LLMError` only.

## 1. The problem

`runCaseSafely` retries `Refusal` too. Permanent refusals should fail immediately.

## 2. Default TypeScript solution

```ts
for (let i = 0; i <= retries; i++) { try { return await run(); } catch ... }
```

Retries everything.

## 3. What breaks

No error discrimination; wrapping outer `forEach` reruns successful cases.

## 4. Thunk solution by hand

Retry only when `error._tag === "LLMError"`, per case.

## 5. How this maps to Effect

`Effect.retry({ schedule: Schedule.recurs(3), while: (e) => e._tag === "LLMError" })`.

See [12.5 — Evals](../../../course/12.5-evals.md) and [06.5 — Schedules](../../../course/06.5-schedules.md).

## 6. Trade-off

Retry-all is simpler; selective retry for permanent vs transient errors.

## 7. When plain TypeScript is enough

Deterministic agents with no transient failures.

## 8. Course chapters

- [12.5 — Evals](../../../course/12.5-evals.md) — retry per case.
- [06.5 — Schedules](../../../course/06.5-schedules.md) — conditional retry.

## 9. Now do the exercise

Open `exercise.ts`. Add `while: (e) => e._tag === "LLMError"` so `Refusal` fails at once.
