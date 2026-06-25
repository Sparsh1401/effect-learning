# 04 · Catch and recover, with narrowing

**Type:** implementation · **Time:** 20 min

You're given `risky(n)` which can fail with `Transient` (retryable) or `Fatal` (not). Build
`handle(n)` so that:

Read [`OLD.md`](./OLD.md) first. It shows why broad `try/catch` needs manual rethrow, then maps the
hand-written tagged-result version to `Effect.catchTag` subtracting one error from `E`.

- `Transient` -> recover to the string `"recovered"`.
- `Fatal` -> **stays** a failure (do NOT catch it).
- success -> map the number to `"ok:<n>"`.

The point: `catchTag` removes _only_ the handled tag from `E`. After handling `Transient`, the
return type's `E` must be exactly `Fatal` — proof you didn't over-catch.

## Staged hints

1. **Directional:** handle one tag, leave the other in the channel.
2. **API:** `Effect.map`, `Effect.catchTag("Transient", () => Effect.succeed("recovered"))`.
3. **Partial:** `risky(n).pipe(Effect.map(...), Effect.catchTag("Transient", ...))`.
4. Do NOT use `catchAll` — that would swallow `Fatal` too.

## Completion criteria

- [ ] `handle` return type is `Effect<string, Fatal>` (Transient gone, Fatal remains).
- [ ] Tests green.
