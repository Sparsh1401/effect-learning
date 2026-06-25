# MCP·03 · stderr discipline

🎯 Stdio MCP transports reserve stdout for JSON-RPC; logs must go to stderr.

🛠️ **Do:** route diagnostic logs to the stderr sink.

💯 **Stretch:** explain why a single stdout log corrupts a stdio protocol stream.

## Hints

1. Model stdout and stderr as separate refs.
2. Protocol responses use stdout.
3. Logs use stderr.
4. The fix is routing, not suppressing all observability.

## 🏁 Gate

- [ ] `writeLog` appends to stderr and leaves stdout empty.
