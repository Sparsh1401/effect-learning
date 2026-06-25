import { Context, Data, Effect } from "effect";

export class ProjectNotFound extends Data.TaggedError("ProjectNotFound")<{
  readonly projectId: string;
}> {}
export interface Deployment {
  readonly id: string;
  readonly projectId: string;
  readonly status: string;
}

export class DeploymentRepo extends Context.Tag("app/DeploymentRepo")<
  DeploymentRepo,
  {
    readonly projectExists: (id: string) => Effect.Effect<boolean>;
    readonly create: (d: Deployment) => Effect.Effect<void>;
  }
>() {}
export class DeploymentQueue extends Context.Tag("app/DeploymentQueue")<
  DeploymentQueue,
  { readonly offer: (id: string) => Effect.Effect<void> }
>() {}
export class IdGen extends Context.Tag("app/IdGen")<
  IdGen,
  { readonly next: Effect.Effect<string> }
>() {}

// TODO: check project -> create QUEUED -> enqueue. Fail ProjectNotFound if unknown.
export const createDeployment = (
  projectId: string,
): Effect.Effect<
  Deployment,
  ProjectNotFound,
  DeploymentRepo | DeploymentQueue | IdGen
> => Effect.fail(new ProjectNotFound({ projectId })); // <- fix me
