# OLD.md — Cached tool

Read this before `exercise.ts`. Cache expensive tool results; let failures expire quickly.

## 1. The problem

`makeCachedTool` calls `work(key)` every time. Transient failures are not cached briefly; successes are not reused.

## 2. Default TypeScript solution

```ts
const cache = new Map<string, string>();
function call(key: string) {
  if (cache.has(key)) return cache.get(key)!;
  const result = work(key);
  cache.set(key, result);
  return result;
}
```

No TTL, no separate failure expiry, no typed errors in cache.

## 3. What breaks

Stale successes forever; transient errors either uncached (hammering) or cached forever (poison).

## 4. Thunk solution by hand

Store `{ value | error, expiresAt }` per key. Pick TTL from success vs failure. Re-run when `nowMs >= expiresAt`.

## 5. How this maps to Effect

`Ref<HashMap>` cache inside `Effect.gen`; `call` checks expiry before returning cached value or error.

See [13 — MCP server](../../../course/13-mcp-server.md) on cached tools.

## 6. Trade-off

No cache for always-fresh data. TTL cache for expensive idempotent lookups.

## 7. When plain TypeScript is enough

Cheap, always-fresh tool handlers.

## 8. Course chapters

- [13 — MCP server](../../../course/13-mcp-server.md) — tool caching.
- [06.5 — Schedules](../../../course/06.5-schedules.md) — timing and retry adjacent patterns.

## 9. Now do the exercise

Open `exercise.ts`. Cache by key with `successTtlMs` for values and `failureTtlMs` for errors.
