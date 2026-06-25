# 02 · The ergonomic service (`Effect.Service`)

**Type:** implementation · **Time:** 20 min

Re-do the previous idea with `Effect.Service`, which bundles tag + interface + a default
`Layer` (`.Default`). This is the modern default for a service that owns one implementation
(opencode uses this shape extensively for repos/clients).

Read [`OLD.md`](./OLD.md) first. It shows import-time singleton construction, the hand-written lazy
layer idea, and how that maps to `Effect.Service` with a `Ref`-backed default implementation.

Define `Counter` with a default impl backed by a `Ref`, exposing:

- `increment: Effect<number>` (returns the new value)
- `value: Effect<number>`

Then `bumpTwice` increments twice and returns the value. Provide `Counter.Default` to run it.

## Staged hints

1. **Directional:** `Effect.Service` with an `effect:` that allocates the `Ref` and returns the methods.
2. **API:** `class Counter extends Effect.Service<Counter>()("Counter", { effect: Effect.gen(...) }) {}`; use `Counter.Default`.
3. **Partial:** inside the effect, `const ref = yield* Ref.make(0); return { increment: Ref.updateAndGet(ref, n=>n+1), value: Ref.get(ref) };`.

## Completion criteria

- [ ] `Counter.Default` exists and provides a working counter.
- [ ] `bumpTwice` returns 2 from a fresh counter. Test green.
