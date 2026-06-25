# D·01 · Mini actor

🎯 Model actor-style serialized state updates with an Effect service object.

🛠️ **Do:** keep actor state in a `Ref` and make `increment` an atomic update.

💯 **Stretch:** prove 100 concurrent messages produce a final count of 100.

## Hints

1. A real cluster actor has a mailbox; this core-effect stand-in focuses on serialized state.
2. `Ref.update` is atomic.
3. `Effect.all(..., { concurrency: "unbounded" })` creates pressure.
4. `get` reads the current count.

## 🏁 Gate

- [ ] 100 concurrent increments produce `100`.
