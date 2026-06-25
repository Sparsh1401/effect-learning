# 02 · Wrap the messy world into typed Effects

**Type:** refactor · **Time:** 20 min

The outside world throws and rejects. Your job: build a clean boundary so the _type_ tells the
truth. Implement two wrappers in `exercise.ts`, each converting a thrown error into a **tagged**
error (never re-throw, never `new Error()` in the catch).

Read [`OLD.md`](./OLD.md) first. It shows the default TypeScript implementation, the hand-written
thunk/`Result` version, and how `Effect.try`, `Effect.tryPromise`, `Effect.fail`, and `Effect.gen`
remove the manual plumbing.

1. `parseJson(input)` — wraps `JSON.parse`. On throw, fail with `JsonParseError`.
2. `fetchUserName(id)` — wraps a flaky async `lookup` (provided). On reject, fail with
   `LookupFailed`; on a missing user, fail with `UserNotFound`.

## Staged hints

1. **Directional:** synchronous throwing -> one constructor; a Promise that rejects -> another.
2. **API:** `Effect.try({ try, catch })` and `Effect.tryPromise({ try, catch })`.
3. **Partial:** `Effect.try({ try: () => JSON.parse(input), catch: (cause) => new JsonParseError({ cause }) })`.
4. For `UserNotFound`, branch _after_ a successful lookup with `Effect.flatMap` or an `if` in `gen`.

## Completion criteria

- [ ] No `throw` and no `new Error()` in your code.
- [ ] Both failure modes of `fetchUserName` are distinct tagged errors in `E`.
- [ ] Tests green.
