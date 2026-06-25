# 05 · Same logic, two styles

**Type:** implementation · **Time:** 20 min

Implement the _same_ pipeline twice to feel when each style is clearer.

Read [`OLD.md`](./OLD.md) first. It shows `.then` vs `async/await`, the hand-written `map`/`flatMap`
thunk model, and how that maps to both `Effect.gen` and `pipe`.

Given `getUser(id)` and `getOrders(userId)` (provided), produce a summary
`{ name, orderCount }`:

- `summaryGen` — using `Effect.gen` / `yield*`.
- `summaryPipe` — using `.pipe` with `Effect.flatMap` / `Effect.map`.

Both have the same signature. Decide for yourself which reads better here (multiple
intermediate values usually favor `gen`).

## Staged hints

1. **Directional:** `gen` binds intermediates to consts; `pipe` threads one value with flatMap.
2. **API:** `Effect.gen`, `yield*`; `Effect.flatMap`, `Effect.map`.
3. **Partial pipe:** `getUser(id).pipe(Effect.flatMap((u) => getOrders(u.id).pipe(Effect.map((o) => ({ name: u.name, orderCount: o.length })))))`.

## Completion criteria

- [ ] Both functions return identical results.
- [ ] Tests green.
- [ ] Write one sentence in your notes: which style won here and why.
