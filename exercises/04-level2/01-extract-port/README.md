# L2·01 · Extract a port + adapter

**Type:** refactor · **Time:** 25 min

Turn the concrete Level-1 store into a **port** (`Context.Tag`) with an in-memory **adapter**
(`Layer`). Consumers depend on the tag only.

- `DeploymentRepo` tag: `{ create(d), findById(id) }`; `findById` fails `DeploymentNotFound`.
- `InMemoryDeploymentRepo` — `Layer` backed by `Ref<HashMap>`.
- `getDeployment(id)` — reads the repo (its `R` is `DeploymentRepo`).

## Hints

1. The adapter is `Layer.effect(DeploymentRepo, Effect.gen(...))` allocating the `Ref`.
2. `DeploymentRepo.of({...})`; `HashMap.get` + `catchTag("NoSuchElementException", ...)`.
3. `getDeployment = (id) => Effect.gen(function*(){ const r = yield* DeploymentRepo; return yield* r.findById(id) })`.

## Completion criteria

- [ ] `getDeployment` type is `Effect<Deployment, DeploymentNotFound, DeploymentRepo>`.
- [ ] Test green with the in-memory layer provided.
