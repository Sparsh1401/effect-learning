# 06 · A tiny in-memory store with `Ref`

**Type:** implementation · **Time:** 25 min

Build a `makeStore<V>()` that returns an effectful key/value store backed by a
`Ref<HashMap<string, V>>`. This is the seed of the `DeploymentStore` you build in Level 1.

Read [`OLD.md`](./OLD.md) first. It shows the lost-update bug with a plain `let`, the hand-written
serialized state-cell idea, and how that maps to `Ref.make`, `Ref.get`, and `Ref.update`.

API to implement:

- `set(key, value): Effect<void>`
- `get(key): Effect<V, NotFound>` — fails `NotFound` if missing.
- `update(key, f): Effect<void, NotFound>` — apply `f` to the existing value.
- `size: Effect<number>`

`makeStore` itself returns an `Effect` (it allocates a `Ref`).

## Staged hints

1. **Directional:** allocate one `Ref` holding a `HashMap`; each method is an effect over it.
2. **API:** `Ref.make`, `Ref.get`, `Ref.update`, `HashMap.empty/set/get/has/size`, `Option`.
3. **Partial:** `get = (k) => Ref.get(ref).pipe(Effect.flatMap((m) => HashMap.get(m, k)), Effect.catchTag("NoSuchElementException", () => Effect.fail(new NotFound({ key: k }))))`.
4. `update` = read, fail if absent, else `Ref.update` with the transformed value.

## Completion criteria

- [ ] All store tests green, including `NotFound` on missing keys.
- [ ] No plain `let` mutation — state lives in the `Ref`.
