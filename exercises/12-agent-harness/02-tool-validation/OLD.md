# OLD.md — Tool validation

Read this before `exercise.ts`. Tool calls should fail as typed data when the model provides malformed input.

## 1. The problem

The registry calls `tool.run(input)` directly on `unknown` input. Invalid shapes reach the implementation or throw unexpectedly instead of returning `ToolError`.

## 2. Default TypeScript solution

```ts
const registry = {
  call: (name: string, input: unknown): string => {
    const tool = tools[name];
    if (!tool) throw new Error(`unknown tool: ${name}`);
    return tool.run(input as string); // unsafe cast
  },
};
```

## 3. What breaks

Throws and casts hide two failure modes: unknown tool vs invalid input. Callers cannot handle failures as typed data in the `E` channel.

## 4. Thunk solution by hand

```ts
type Result<A, E> =
  | { _tag: "Ok"; value: A }
  | { _tag: "Err"; error: E };

const callOld = (name: string, input: unknown): Result<string, ToolError> => {
  const tool = tools[name];
  if (!tool) return { _tag: "Err", error: { message: `unknown tool: ${name}` } };
  if (!tool.validate(input)) return { _tag: "Err", error: { message: "invalid input" } };
  return { _tag: "Ok", value: tool.run(input) };
};
```

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| `Result<string, ToolError>` | `Effect.Effect<string, ToolError>` |
| validator gate | `if (!tool.validate(input)) Effect.fail(...)` |
| registry boundary | keep input as `unknown` until validated |

See [12 — Agent harness](../../../course/12-capstone-agent-harness.md) — Tools row in the Flue mapping table.

## 6. Trade-off

Trusting the model to always send valid JSON is faster to write. Validation matters at the registry boundary where input is adversarial.

## 7. When plain TypeScript is enough

Internal tools with typed TypeScript call sites (no `unknown`) can skip runtime validation.

## 8. Course chapters

- [12 — Capstone agent harness](../../../course/12-capstone-agent-harness.md) — tool registry and validation.
- [13 — MCP server](../../../course/13-mcp-server.md) — protocol-level input validation.

## 9. Now do the exercise

Open `exercise.ts`. Call `tool.validate(input)` before `tool.run`; fail with `ToolError` when validation fails.
