# OLD.md — stderr discipline

Read this before `exercise.ts`. Stdio MCP transports reserve stdout for JSON-RPC; logs go to stderr.

## 1. The problem

`writeLog` appends to `stdout`. One diagnostic line corrupts the protocol stream.

## 2. Default TypeScript solution

```ts
function writeLog(message: string) {
  process.stdout.write(message + "\n");
}
```

## 3. What breaks

Stdout is the wire protocol. Logs mixed into JSON-RPC produce parse failures on the client.

## 4. Thunk solution by hand

Separate sinks: `protocol.write(response)` vs `diagnostics.write(logLine)`.

## 5. How this maps to Effect

Route `writeLog` to `Ref.update(sinks.stderr, ...)` — leave `stdout` for protocol responses only.

See [13 — MCP server](../../../course/13-mcp-server.md) on stdio transport discipline.

## 6. Trade-off

Console.log in dev is fine. Separate channels for stdio MCP in production.

## 7. When plain TypeScript is enough

HTTP transport where logs and responses use different connections.

## 8. Course chapters

- [13 — MCP server](../../../course/13-mcp-server.md) — stdio vs HTTP transports.
- [10 — Alchemy IaC](../../../course/10-alchemy-iac.md) — operational logging at deploy edge.

## 9. Now do the exercise

Open `exercise.ts`. Change `writeLog` to append to `stderr`, not `stdout`.
