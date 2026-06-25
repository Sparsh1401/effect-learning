# MCP·02 · Resource effect

🎯 MCP resources are lazy effects behind URIs, and missing resources should be typed protocol failures.

🛠️ **Do:** look up the URI and fail `ProtocolError` when it does not exist.

💯 **Stretch:** keep resource reading lazy: no content work until `readResource` is called.

## Hints

1. Use a readonly record as the fake document store.
2. `readResource(uri)` is just an Effect.
3. Missing URI is an expected protocol error.
4. Never throw from a resource handler.

## 🏁 Gate

- [ ] Existing resource returns content.
- [ ] Missing resource fails.
