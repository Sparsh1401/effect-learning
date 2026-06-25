# E·04 · Aggregate with Ref

**Type:** implementation · **Time:** 25 min

Accumulate run statistics immutably in a `Ref` while iterating. A case "passes" if its score >= the
threshold.

- `aggregate(scores, threshold)` -> `{ total, passed, sumScore }`.
- Use a `Ref<RunStats>` updated inside `Effect.forEach`. `Ref.update` returns a NEW value.

## Hints

1. `Ref.make<RunStats>({ total: 0, passed: 0, sumScore: 0 })`.
2. `Effect.forEach(scores, (v) => Ref.update(stats, (s) => ({...})))`.
3. Read the final value with `Ref.get`.

## Completion criteria

- [ ] `total`, `passed`, `sumScore` correct for the dataset. Tests green.
