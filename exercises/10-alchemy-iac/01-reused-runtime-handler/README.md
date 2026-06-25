# IaC·01 · Reused runtime handler

🎯 A serverless handler should build its Effect runtime once and reuse it across warm invocations.

🛠️ **Do:** create the `ManagedRuntime` outside the returned handler function.

💯 **Stretch:** expose `dispose()` so tests and shutdown hooks can release scoped resources.

## Hints

1. `ManagedRuntime.make(AppLive)` belongs at process scope.
2. The handler itself is the edge where `runtime.runPromise` is allowed.
3. A scoped service can prove the runtime was built once.
4. Dispose the runtime when the process shuts down.

## 🏁 Gate

- [ ] Two invocations build the layer once.
- [ ] Dispose runs the finalizer.
