# OLD.md — Hello tool

Read this before `exercise.ts`. Model an MCP tool as a typed callable with validated input.

## 1. The problem

`addTool` casts `unknown` input without validation. Malformed input produces `NaN` instead of `ProtocolError`.

## 2. Default TypeScript solution

```ts
function addTool(input: unknown): number {
  const { a, b } = input as { a: number; b: number };
  return a + b;
}
```

## 3. What breaks

Unsafe cast hides protocol failures. External LLM clients send malformed JSON routinely.

## 4. Thunk solution by hand

```ts
const addOld = (input: unknown): Result<number, ProtocolError> =>
  isAddInput(input)
    ? { _tag: "Ok", value: input.a + input.b }
    : { _tag: "Err", error: { message: "invalid add input" } };
```

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| `Result<number, ProtocolError>` | `Effect.Effect<number, ProtocolError>` |
| validator gate | `isAddInput(input) ? succeed : fail` |

See [13 — MCP server](../../../course/13-mcp-server.md) — Tools primitive.

## 6. Trade-off

Cast is fine for trusted callers. Validate at the MCP boundary where input is `unknown`.

## 7. When plain TypeScript is enough

Internal typed call sites with no external protocol.

## 8. Course chapters

- [13 — MCP server](../../../course/13-mcp-server.md) — tool handlers.
- [11 — Effect × AI](../../../course/11-effect-ai-and-lalph.md) — Schema-validated tools.
- [12 — Agent harness](../../../course/12-capstone-agent-harness.md) — registry validation pattern.

## 9. Now do the exercise

Open `exercise.ts`. Validate with `isAddInput` before computing; fail `ProtocolError` on bad input.
