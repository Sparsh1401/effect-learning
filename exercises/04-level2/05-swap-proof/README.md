# L2·05 · Prove the swap

**Type:** implementation · **Time:** 20 min

The whole point of ports: run the _same_ logic against different layers. Implement
`fetchOrFail(id)` on a `Store` port, then the test runs it twice — once with a working layer,
once with a layer whose `get` always fails `RepoError` — proving the error propagates untouched.

- `Store` tag: `{ get(id): Effect<string, RepoError> }`.
- `fetchOrFail(id)` -> reads the store (R = Store).
- Implement `WorkingStore` (returns `value:<id>`) and `BrokenStore` (always `RepoError`).

## Hints

1. `fetchOrFail` just `yield*`s the tag and calls `get`.
2. Two `Layer.succeed(Store, {...})` with different behavior.
3. The test asserts success with one layer, failure with the other — same `fetchOrFail`.

## Completion criteria

- [ ] `fetchOrFail` unchanged across both runs; behavior follows the provided layer. Tests green.
