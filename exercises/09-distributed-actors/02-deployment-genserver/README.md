# D·02 · Deployment genserver

🎯 Represent a deployment process with actor-like commands and a state machine.

🛠️ **Do:** reject illegal command order and keep the current status in actor state.

💯 **Stretch:** expose query commands (`getStatus`) alongside mutation commands.

## Hints

1. Start in `QUEUED`.
2. `startBuild` moves `QUEUED -> BUILDING`.
3. `finish` is legal only from `BUILDING`.
4. Illegal commands fail with `IllegalTransition`.

## 🏁 Gate

- [ ] `finish` before `startBuild` fails.
- [ ] `startBuild` then `finish` reaches `READY`.
