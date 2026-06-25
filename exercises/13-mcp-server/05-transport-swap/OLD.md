# OLD.md — Transport swap

Read this before `exercise.ts`. Tool handlers must not change when switching stdio to HTTP transport.

## 1. The problem

`makeServer` prefixes results with `http:` in HTTP mode. Transport leaks into handler semantics.

## 2. Default TypeScript solution

```ts
function call(tool, input, transport) {
  const out = tools[tool](input);
  return transport === "http" ? `http:${out}` : out;
}
```

## 3. What breaks

Same toolkit produces different results per transport. Tests cannot share handler logic. Layers are coupled.

## 4. Thunk solution by hand

```ts
const callOld = (toolkit, name, input) => toolkit[name](input);
// transport only wraps framing at the wire edge, not tool output
```

## 5. How this maps to Effect

Delegate to `toolkit[toolName](input)` unchanged. Transport owns connection/framing, not result transformation.

See [13 — MCP server](../../../course/13-mcp-server.md) — transport vs toolkit separation.

## 6. Trade-off

Transport-specific formatting at the edge is fine for wire encoding. Tool *results* should be identical.

## 7. When plain TypeScript is enough

Single transport deployment with no swap requirement.

## 8. Course chapters

- [13 — MCP server](../../../course/13-mcp-server.md) — stdio and HTTP transports.
- [08 — ManagedRuntime](../../../course/08-bonus-rpc-managed-runtime.md) — edge runtime vs core logic.
- [02 — Services and layers](../../../course/02-services-and-layers.md) — decouple transport from services.

## 9. Now do the exercise

Open `exercise.ts`. Remove transport-based result mutation; call the toolkit handler unchanged in both modes.
