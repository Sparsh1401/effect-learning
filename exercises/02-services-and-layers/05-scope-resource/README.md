# 05 · Resources that always release (`Scope`)

**Type:** implementation · **Time:** 30 min

The rule: a resource's cleanup runs on **success, failure, and interruption**. Prove it.
Implement `tracked(log)` — an `acquireRelease` resource that appends `"open"` on acquire and
`"close"` on release. The three tests then drive it through all three exits and assert the log
ends with `"close"` every time.

Read [`OLD.md`](./OLD.md) first. It shows `try/finally`, a hand-written scope/finalizer stack, and
how that maps to `Effect.acquireRelease` plus `Scope`.

- `tracked(log): Effect<"handle", never, Scope>` — acquires logging "open", releases logging "close".

## Staged hints

1. **Directional:** `Effect.acquireRelease(acquire, release)` registers cleanup with the Scope.
2. **API:** `Effect.acquireRelease`, `Ref.update`, `Effect.scoped`, `Effect.fork`, `Fiber.interrupt`.
3. **Partial:** `Effect.acquireRelease(Ref.update(log, a => [...a, "open"]).pipe(Effect.as("handle")), () => Ref.update(log, a => [...a, "close"]))`.
4. The interruption test forks a fiber that acquires then `Effect.never`, then interrupts it.

## Completion criteria

- [ ] Log is `["open","close"]` on success, on failure, and on interruption.
- [ ] Tests green.
