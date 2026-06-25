# 01 · Your first service contract (`Context.Tag`)

**Type:** implementation · **Time:** 20 min

Define an `IdGen` service contract (the _port_) and a function that uses it. Don't implement
the generator yet — that's a `Layer` the _caller_ provides. This is the core move of DI in
Effect: depend on a tag, receive the impl through `R`.

Read [`OLD.md`](./OLD.md) first. It shows the singleton/default TypeScript approach, the hand-written
environment thunk, and how that maps to `Context.Tag` plus the `R` channel.

- `IdGen` tag with shape `{ next: Effect<string> }`.
- `newDeploymentId` — reads `IdGen`, returns `"dep_" + next`. Its `R` must be `IdGen`.

The test provides a **deterministic** `IdGen` so output is predictable.

## Staged hints

1. **Directional:** the tag is a typed key; consuming it adds it to `R`.
2. **API:** `Context.Tag("IdGen")<IdGen, { next: Effect<string> }>`; `const gen = yield* IdGen`.
3. **Partial:** `Effect.gen(function* () { const gen = yield* IdGen; const id = yield* gen.next; return 'dep_' + id; })`.

## Completion criteria

- [ ] `newDeploymentId` type is `Effect<string, never, IdGen>`.
- [ ] Test green with the provided deterministic layer.
