# L2·02 · A use-case wired from ports

**Type:** implementation · **Time:** 35 min

Implement the `createDeployment` use-case depending on **three ports**: `DeploymentRepo`,
`DeploymentQueue`, `IdGen`. It checks the project exists, persists a QUEUED deployment, and
enqueues it. Test it with **fake layers** only — no real IO.

- `createDeployment(projectId)` -> creates + enqueues; fails `ProjectNotFound` if unknown.
- Provide fakes: a repo recording creates, a queue recording offers, a deterministic `IdGen`.

## Hints

1. `yield*` all three tags, then sequence: check project -> create -> offer.
2. The fakes are `Layer`s over `Ref`s you can read back in the test.
3. Project existence: a `ReadonlySet<string>` captured by the repo fake, or a separate check.

## Completion criteria

- [ ] Creating for a known project records exactly one create and one offer.
- [ ] Unknown project -> `ProjectNotFound`, nothing enqueued. Tests green.
