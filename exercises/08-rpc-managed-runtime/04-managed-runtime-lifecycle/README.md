# RPC·04 · ManagedRuntime lifecycle

🎯 Build a long-lived `ManagedRuntime`, run effects against it, then dispose it cleanly.

🛠️ **Do:** provide a scoped service whose finalizer appends `"close"`; disposal must run that finalizer.

💯 **Stretch:** prove layer acquisition happens once while the runtime is alive.

## Hints

1. `ManagedRuntime.make(layer)` builds a process-level runtime.
2. `Layer.scoped` can acquire a service with a finalizer.
3. `runtime.runPromise(program)` runs effects requiring that layer.
4. `runtime.dispose()` releases scoped services.

## 🏁 Gate

- [ ] Touching the service logs `open`, `touch`.
- [ ] Disposing the runtime adds `close`.
