# OLD.md — Bounded concurrency

Read this before `exercise.ts`. Run the dataset concurrently but capped.

## 1. The problem

`runAll` uses `concurrency: 1`. Real evals need parallel execution without unbounded parallelism.

## 2. Default TypeScript solution

```ts
Promise.all(dataset.map(runCase)); // unbounded
```

## 3. What breaks

No worker cap, no typed error channel, rate-limit risk.

## 4. Thunk solution by hand

Manual worker pool with fixed cap — error-prone for order and errors.

## 5. How this maps to Effect

`Effect.forEach(dataset, runCase, { concurrency: 5 })` — order preserved, `E` typed.

See [12.5 — Evals](../../../course/12.5-evals.md).

## 6. Trade-off

Sequential is simplest; bounded concurrency for IO-bound independent cases.

## 7. When plain TypeScript is enough

Tiny datasets where sequential runtime is fine.

## 8. Course chapters

- [12.5 — Evals](../../../course/12.5-evals.md) — concurrent case execution.
- [06 — Level 4 scalable](../../../course/06-level4-scalable.md) — concurrency.

## 9. Now do the exercise

Open `exercise.ts`. Change `Effect.forEach` to use `concurrency: 5`.
