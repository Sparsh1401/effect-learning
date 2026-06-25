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

// TODO: back the store with a Ref<HashMap<string, Deployment>>.
export const makeDeploymentStore = (): Effect.Effect<DeploymentStore> =>
  Effect.succeed({
    put: () => Effect.void,
    get: (id) => Effect.fail(new DeploymentNotFound({ id })),
  }); // <- fix me

// TODO: guard project existence, then insert a fresh QUEUED deployment.
export const createDeployment = (
  store: DeploymentStore,
  projects: ReadonlySet<string>,
  projectId: string,
  id: string,
): Effect.Effect<Deployment, ProjectNotFound> =>
  Effect.fail(new ProjectNotFound({ projectId })); // <- fix me
