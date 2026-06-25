import { Context, Data, Effect, HashMap, Layer, Ref } from "effect";

export interface Deployment {
  readonly id: string;
  readonly status: string;
}
export class DeploymentNotFound extends Data.TaggedError("DeploymentNotFound")<{
  readonly id: string;
}> {}

export class DeploymentRepo extends Context.Tag("app/DeploymentRepo")<
  DeploymentRepo,
  {
    readonly create: (d: Deployment) => Effect.Effect<void>;
    readonly findById: (
      id: string,
    ) => Effect.Effect<Deployment, DeploymentNotFound>;
  }
>() {}

// TODO: implement the in-memory adapter (Ref<HashMap>).
export const InMemoryDeploymentRepo: Layer.Layer<DeploymentRepo> =
  Layer.succeed(DeploymentRepo, {
    create: () => Effect.void,
    findById: (id) => Effect.fail(new DeploymentNotFound({ id })),
  }); // <- fix me

// TODO: read the repo and return the deployment.
export const getDeployment = (
  id: string,
): Effect.Effect<Deployment, DeploymentNotFound, DeploymentRepo> =>
  Effect.fail(new DeploymentNotFound({ id })); // <- fix me
