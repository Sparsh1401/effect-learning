# RPC·01 · Define and serve

🎯 Build a tiny shared RPC-shaped contract and serve it in-process.

🛠️ **Do:** make `CreateDeployment` return a typed success for known projects and a typed `ProjectNotFound` for unknown projects.

💯 **Stretch:** notice the client depends on the contract shape, not a network transport.

## Hints

1. Model the RPC client as a plain interface.
2. Expected failures stay in the `E` channel.
3. A direct client can just delegate to handlers.
4. Do not throw for domain failures.

## 🏁 Gate

- [ ] Success round-trips.
- [ ] `ProjectNotFound` round-trips as a typed failure.
