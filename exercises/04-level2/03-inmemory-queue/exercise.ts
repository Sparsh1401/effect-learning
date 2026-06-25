import { Context, Effect, Layer, Queue } from "effect";

export class DeploymentQueue extends Context.Tag("app/DeploymentQueue")<
  DeploymentQueue,
  {
    readonly offer: (id: string) => Effect.Effect<void>;
    readonly take: Effect.Effect<string>;
  }
>() {}

// TODO: back it with Queue.unbounded.
export const InMemoryDeploymentQueue: Layer.Layer<DeploymentQueue> =
  Layer.succeed(DeploymentQueue, {
    offer: () => Effect.void,
    take: Effect.succeed("TODO"),
  }); // <- fix me
