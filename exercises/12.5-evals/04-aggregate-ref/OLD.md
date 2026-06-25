# OLD.md — Aggregate with Ref

Read this before `exercise.ts`. Accumulate run statistics in a `Ref` while iterating.

## 1. The problem

`aggregate` returns zeros instead of `{ total, passed, sumScore }`.

## 2. Default TypeScript solution

```ts
for (const v of scores) { total++; sumScore += v; if (v >= threshold) passed++; }
```

Fine sync; unsafe across concurrent fibers.

## 3. What breaks

Mutable locals don't compose inside concurrent Effects.

## 4. Thunk solution by hand

Pure `reduce` — the Ref version is for interleaved Effect steps.

## 5. How this maps to Effect

`Ref.make` + `Effect.forEach` + `Ref.update` + `Ref.get`.

See [12.5 — Evals](../../../course/12.5-evals.md).

## 6. Trade-off

`reduce` for sync; `Ref` inside concurrent `forEach`.

## 7. When plain TypeScript is enough

Sync post-processing after all cases complete.

## 8. Course chapters

- [12.5 — Evals](../../../course/12.5-evals.md) — aggregation.
- [01 — Ref counter](../../01-foundations/06-ref-counter/OLD.md) — `Ref` basics.

## 9. Now do the exercise

Open `exercise.ts`. Use `Ref.make<RunStats>`, update in `Effect.forEach`, return with `Ref.get`.
