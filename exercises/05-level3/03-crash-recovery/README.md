# L3·03 · Crash recovery (visibility timeout)

**Type:** implementation · **Time:** 30 min · **Bloom:** Apply

🎯 A worker claims a job, then crashes before acking. The job must become claimable again so it isn't
lost forever.

🧠 Durable queues use a **visibility timeout**: a claim records _when_ it was taken; if it isn't acked
within the timeout, the system assumes the worker died and lets someone else reclaim it.

🛠️ **Do:** implement `claim(now)` so it returns `true` when the job is free _or_ the previous claim is
older than `visibilityMs`; `ack` clears the claim.

🔬 **Debug:** the starter never expires a lock — once claimed, the job is stuck forever even if the
worker died. Add the expiry check.

💯 **Stretch:** what breaks if you ack _before_ the build finishes instead of after? (Relate to
`Effect.ensuring`.) When would at-least-once delivery duplicate work, and how does idempotency — L3·01 —
save you?

## Hints

1. Hold `claimedAt: number | null` in a `Ref`.
2. Reclaimable when `at === null || now - at >= visibilityMs`.
3. `Ref.modify(ref, at => [acquired, newAt] as const)`.

## 🏁 Gate

- [ ] Fresh claim succeeds; a too-soon re-claim fails; a claim after the timeout succeeds. Test green.
