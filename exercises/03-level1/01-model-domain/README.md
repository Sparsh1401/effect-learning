# L1·01 · Model the domain

**Type:** implementation · **Time:** 25 min

Before any logic, model the data so illegal states are hard to build. Implement:

- Branded `ProjectId` and `DeploymentId` (a `ProjectId` must NOT be assignable to `DeploymentId`).
- `DeploymentStatus` union: `"QUEUED" | "BUILDING" | "READY" | "FAILED"`.
- `Deployment` interface (id, projectId, status, createdAt, logs, artifactPath).
- `makeDeployment(id, projectId, now)` -> a fresh `QUEUED` deployment with empty logs, null artifact.

## Staged hints

1. **Directional:** brands attach a phantom tag to `string` so two id types stay distinct.
2. **API:** `Brand.nominal<ProjectId>()`, `type ProjectId = string & Brand.Brand<"ProjectId">`.
3. **Partial:** `makeDeployment` just returns the literal object with `status: "QUEUED"`.

## Completion criteria

- [ ] Passing a `ProjectId` where a `DeploymentId` is required is a _type error_.
- [ ] `makeDeployment` produces a correct QUEUED record. Test green.
