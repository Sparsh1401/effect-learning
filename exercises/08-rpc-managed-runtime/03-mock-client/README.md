# RPC·03 · Mock client

🎯 Client code should depend only on the RPC client contract, so tests can provide a fake client.

🛠️ **Do:** read `DeploymentClient` from context and call it.

💯 **Stretch:** never import server handlers into client logic.

## Hints

1. Put the client behind a `Context.Tag`.
2. The use-case requires `DeploymentClient` in `R`.
3. Tests can provide a fake implementation with `Effect.provideService`.
4. This is module 02 ports/adapters at the RPC boundary.

## 🏁 Gate

- [ ] Fake client drives the client use-case.
