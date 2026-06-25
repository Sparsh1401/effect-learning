# L4·03 · Timeout cleanup

🎯 A timed-out build is interrupted, and scoped resources still release.

🛠️ **Do:** acquire the sandbox with `Effect.acquireRelease`, run it in `Effect.scoped`, and wrap it with `timeoutFail`.

💯 **Stretch:** prove the log is `open`, then `close`, even though the build never completes.

## Hints

1. The acquire step appends `"open"`.
2. The release step appends `"close"`.
3. The simulated build can be `Effect.never`.
4. `timeoutFail` should turn the timeout into a typed `BuildTimedOut` error.

## 🏁 Gate

- [ ] Timeout fails with `BuildTimedOut`.
- [ ] Finalizer still runs.
