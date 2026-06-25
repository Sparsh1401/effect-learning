# 03 · Design a tagged-error vocabulary

**Type:** implementation · **Time:** 25 min

You're modeling deployment creation. Three distinct things can go wrong. Design **one tagged
error per situation**, carrying the data a caller needs to react, then implement
`createDeployment` so its `E` channel is exactly the union of those three.

Read [`OLD.md`](./OLD.md) first. It shows the generic `Error.message` approach, the hand-written
tagged `Result` version, and how that maps to `Data.TaggedError` plus `Effect.fail`.

Rules:

- `ProjectNotFound` — carries `projectId`.
- `QuotaExceeded` — carries `limit` and `current`.
- `NameTaken` — carries the duplicate `name`.

`createDeployment(input, world)` reads a tiny in-memory `world` (provided) and fails with the
right tagged error, or succeeds with a `{ id }`.

## Staged hints

1. **Directional:** error per _situation_, not per _type of value_. Name them for what happened.
2. **API:** `Data.TaggedError("X")<{ fields }>`; in `gen`, `yield* Effect.fail(new X({...}))`.
3. **Partial:** check existence -> quota -> uniqueness, failing fast at each step.
4. The return type's `E` is inferred as the union — don't widen it to `Error`.

## Completion criteria

- [ ] Exactly three tagged errors, each with the specified fields.
- [ ] `createDeployment` return type's `E` is `ProjectNotFound | QuotaExceeded | NameTaken`.
- [ ] Tests green.
