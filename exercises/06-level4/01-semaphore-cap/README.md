# L4·01 · Semaphore cap

🎯 Prove a worker pool never runs more builds than its configured capacity.

🛠️ **Do:** wrap each build in a `Semaphore` permit and track the high-water mark in a `Ref`.

💯 **Stretch:** run many builds concurrently and assert the max in-flight count never exceeds the cap.

## Hints

1. `Effect.makeSemaphore(n)` creates the gate.
2. `sem.withPermits(1)(effect)` scopes permit acquisition/release around an effect.
3. Increment in-flight before the simulated build; decrement in an `ensuring` finalizer.
4. Track `{ current, max }` in one `Ref`.

## 🏁 Gate

- [ ] 20 concurrent builds with cap 3 never report `max > 3`.
