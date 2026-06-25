# OLD.md — Resource effect

Read this before `exercise.ts`. MCP resources are lazy effects behind URIs; missing URIs are typed failures.

## 1. The problem

`readResource` returns `undefined` for missing URIs instead of failing `ProtocolError`.

## 2. Default TypeScript solution

```ts
function readResource(uri: string): string | undefined {
  return docs[uri];
}
```

## 3. What breaks

`undefined` conflates "not found" with valid empty content. Callers must null-check instead of handling typed errors.

## 4. Thunk solution by hand

```ts
const readOld = (uri: string): Result<string, ProtocolError> =>
  uri in docs
    ? { _tag: "Ok", value: docs[uri] }
    : { _tag: "Err", error: { uri } };
```

## 5. How this maps to Effect

Missing URI → `Effect.fail(new ProtocolError({ uri }))`. Lookup stays lazy until `readResource` runs.

See [13 — MCP server](../../../course/13-mcp-server.md) — Resources primitive.

## 6. Trade-off

Optional return for local file reads. Typed failure for protocol handlers.

## 7. When plain TypeScript is enough

Internal config lookup where missing keys are programmer errors.

## 8. Course chapters

- [13 — MCP server](../../../course/13-mcp-server.md) — resource reading.
- [08 — ManagedRuntime](../../../course/08-bonus-rpc-managed-runtime.md) — lazy effect handlers at the edge.

## 9. Now do the exercise

Open `exercise.ts`. Fail `ProtocolError` when the URI is not in `docs`.
