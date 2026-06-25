import { Data, Effect, HashMap, Ref } from "effect";

export type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";
export interface Deployment {
  readonly id: string;
  readonly projectId: string;
  readonly status: DeploymentStatus;
}
export class DeploymentNotFound extends Data.TaggedError("DeploymentNotFound")<{
  readonly id: string;
}> {}
export class ProjectNotFound extends Data.TaggedError("ProjectNotFound")<{
  readonly projectId: string;
}> {}

export interface DeploymentStore {
  readonly put: (d: Deployment) => Effect.Effect<void>;
  readonly get: (id: string) => Effect.Effect<Deployment, DeploymentNotFound>;
}

export const makeDeploymentStore = (): Effect.Effect<DeploymentStore> =>
  Effect.gen(function* () {
    const ref = yield* Ref.make(HashMap.empty<string, Deployment>());
    return {
      put: (d) => Ref.update(ref, (m) => HashMap.set(m, d.id, d)),
      get: (id) =>
        Ref.get(ref).pipe(
          Effect.flatMap((m) => HashMap.get(m, id)),
          Effect.catchTag("NoSuchElementException", () =>
            Effect.fail(new DeploymentNotFound({ id })),
          ),
        ),
    };
  });

export const createDeployment = (
  store: DeploymentStore,
  projects: ReadonlySet<string>,
  projectId: string,
  id: string,
): Effect.Effect<Deployment, ProjectNotFound> =>
  Effect.gen(function* () {
    if (!projects.has(projectId)) {
      return yield* Effect.fail(new ProjectNotFound({ projectId }));
    }
    const deployment: Deployment = { id, projectId, status: "QUEUED" };
    yield* store.put(deployment);
    return deployment;
  });
