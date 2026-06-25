# L1·03 · The in-memory store + create flow

**Type:** implementation · **Time:** 35 min

Build the `DeploymentStore` (a `Ref<HashMap>`) and a `createDeployment` workflow that checks the
project exists before inserting.

- `makeDeploymentStore()` -> `{ put, get }`; `get` fails `DeploymentNotFound`.
- `createDeployment(store, projects, projectId, id)` — if `projectId` not in `projects` (a
  `ReadonlySet`), fail `ProjectNotFound`; else `put` a fresh QUEUED deployment and return it.

## Staged hints

1. **Directional:** the store is exactly exercise `01-foundations/06-ref-counter`, specialized.
2. **API:** `Ref.make(HashMap.empty())`, `HashMap.get/set`, `catchTag("NoSuchElementException", ...)`.
3. **Partial:** in `createDeployment`, guard `projects.has(projectId)` first, then `store.put`.

## Completion criteria

- [ ] `get` on a missing id fails `DeploymentNotFound`.
- [ ] `createDeployment` for an unknown project fails `ProjectNotFound`. Tests green.
