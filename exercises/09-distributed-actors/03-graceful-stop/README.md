# D·03 · Graceful stop

🎯 Stopping an actor should run cleanup and reject future messages.

🛠️ **Do:** set a stopped flag, append a cleanup marker, and make `send` fail after stop.

💯 **Stretch:** make stop idempotent so repeated shutdowns do not double-clean.

## Hints

1. Store stopped state in a `Ref<boolean>`.
2. Check it before handling each message.
3. `ActorStopped` is an expected typed failure.
4. Use `Ref.modify` to make cleanup idempotent.

## 🏁 Gate

- [ ] Stop appends `"close"` once.
- [ ] Send after stop fails.
