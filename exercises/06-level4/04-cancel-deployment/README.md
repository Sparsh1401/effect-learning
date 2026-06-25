# L4·04 · Cancel deployment

🎯 User cancellation should interrupt the build fiber and leave no active deployment fiber behind.

🛠️ **Do:** store running fibers in a `Ref<HashMap>` and interrupt the matching fiber on cancel.

💯 **Stretch:** make cancellation update status to `CANCELLED` from the fiber finalizer.

## Hints

1. `Effect.fork(effect)` starts the build.
2. `Fiber.interrupt(fiber)` requests interruption.
3. `Effect.ensuring(finalizer)` runs on interruption too.
4. Remove the fiber from the active map when cancel completes.

## 🏁 Gate

- [ ] After cancel, status is `CANCELLED`.
- [ ] Active fiber count is zero.
