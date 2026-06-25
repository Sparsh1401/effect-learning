# A·04 · Sandbox finalizer

🎯 Tool sandboxes must close on success, failure, and interruption.

🛠️ **Do:** wrap the tool work in `Effect.acquireRelease`.

💯 **Stretch:** prove interruption still runs the finalizer.

## Hints

1. Acquire appends `"open"`.
2. Release appends `"close"`.
3. Run the tool work after acquire with `zipRight`.
4. Use `Effect.scoped` at the call site.

## 🏁 Gate

- [ ] Interrupted sandbox logs `open`, then `close`.
