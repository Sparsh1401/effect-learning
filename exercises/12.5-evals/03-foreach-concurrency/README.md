# E·03 · Bounded concurrency

**Type:** implementation · **Time:** 20 min

Run the dataset concurrently but bounded. `Effect.forEach` is `Promise.all` with a worker cap and a
typed error channel. Order of results is preserved.

- `runAll(dataset, runCase)` runs every case with `concurrency: 5`, returning results in input order.

## Hints

1. `Effect.forEach(dataset, runCase, { concurrency: 5 })`.
2. `forEach` preserves input order regardless of completion order.
3. The element type of the result is whatever `runCase` succeeds with.

## Completion criteria

- [ ] All cases run; results preserve input order. Tests green.
