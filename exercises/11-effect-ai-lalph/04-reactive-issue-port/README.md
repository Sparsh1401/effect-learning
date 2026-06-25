# AI·04 · Reactive issue port

🎯 Wrap an issue-source adapter as a reactive port whose subscriber sees successful refreshes.

🛠️ **Do:** publish successful fetches to a stream and ignore transient fetch failures so the feed survives.

💯 **Stretch:** fail once, refresh again, and prove the subscriber still receives the next successful state.

## Hints

1. The adapter exposes `issues: Effect<ReadonlyArray<Issue>, IssueFetchError>`.
2. A queue can model the change feed.
3. `refresh` fetches and publishes the latest issues.
4. `Effect.catchAll(() => Effect.void)` keeps a flaky fetch from killing the feed.

## 🏁 Gate

- [ ] A failed refresh does not kill later successful refresh delivery.
