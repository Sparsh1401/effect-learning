# MCP·01 · Hello tool

🎯 Model an MCP tool as a typed callable with validated input and result.

🛠️ **Do:** validate `add` tool input before computing the result.

💯 **Stretch:** keep protocol errors in the typed error channel.

## Hints

1. MCP tools are callable functions with typed parameters and success values.
2. This core exercise uses a validator function instead of Schema.
3. Bad input should fail `ProtocolError`.
4. The handler itself is a normal Effect.

## 🏁 Gate

- [ ] `{ a: 2, b: 3 }` returns `5`.
- [ ] Malformed input fails.
