# L3·02 · Exactly-once claim

**Type:** implementation · **Time:** 25 min · **Bloom:** Analyze

🎯 Two workers race for one queued job. It must build **exactly once** — never twice.

🧠 A claim is a compare-and-set: flip `false → true` atomically and tell the caller whether _they_ did
it. Read-then-write is a race; `Ref.modify` is atomic.

🛠️ **Do:** make `makeJob.claim` resolve `true` for exactly one of N concurrent callers.

🔬 **Debug:** the starter does `Ref.get` then `Ref.set` with a scheduling gap between them — run the
test and watch several workers all "win" the same job.

💯 **Stretch:** explain _why_ `yieldNow()` between read and write makes the bug deterministic, and why
`Ref.modify` removes the window. Could two `Ref.update`s ever interleave like this?

## Hints

1. `Ref.modify(ref, (taken) => [result, newState] as const)` is one atomic step.
2. Winner condition: `[!taken, true]` — return `!taken` (did I flip it?), set state to `true`.
3. In the test, run workers with `Effect.all(..., { concurrency: "unbounded" })`.

## 🏁 Gate

- [ ] Exactly one of 5 concurrent workers builds the job. Test green.
