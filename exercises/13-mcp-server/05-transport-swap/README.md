# MCP·05 · Transport swap

🎯 Tool handlers should not change when switching stdio to HTTP transport.

🛠️ **Do:** keep transport as edge metadata and call the same toolkit handler in both modes.

💯 **Stretch:** test both transports against the same toolkit value.

## Hints

1. The toolkit owns tool behavior.
2. The transport owns connection/protocol framing.
3. The server should delegate to the toolkit unchanged.
4. If a transport changes the result, your layers are coupled incorrectly.

## 🏁 Gate

- [ ] Stdio and HTTP produce identical tool results.
