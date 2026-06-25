# IaC·03 · Bindings to layers

🎯 Cloud bindings are the infrastructure analogue of `Layer.provide`.

🛠️ **Do:** convert DB, queue, and bucket bindings into services in the Effect environment.

💯 **Stretch:** show application logic depends only on service tags, not the infra declaration.

## Hints

1. Define one `Context.Tag` per binding.
2. `Layer.succeed(tag, value)` injects a binding.
3. `Layer.mergeAll` combines bindings.
4. Your program can then require the three services in `R`.

## 🏁 Gate

- [ ] DB, queue, and bucket URLs are all available through layers.
