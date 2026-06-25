import { Context, Effect, Layer, Queue } from "effect";

export class DeploymentQueue extends Context.Tag("app/DeploymentQueue")<
  DeploymentQueue,
  {
    readonly offer: (id: string) => Effect.Effect<void>;
    readonly take: Effect.Effect<string>;
  }
>() {}

// Layer.scoped (not Layer.effect): the queue is a *resource*. acquireRelease registers
// Queue.shutdown as a finalizer so, on layer teardown, fibers blocked on `take` are
// interrupted instead of hanging forever. This is the module-05 scope lesson applied
// to a long-lived in-memory resource.
export const InMemoryDeploymentQueue: Layer.Layer<DeploymentQueue> =
  Layer.scoped(
    DeploymentQueue,
    Effect.gen(function* () {
      const q = yield* Effect.acquireRelease(Queue.unbounded<string>(), (q) =>
        Queue.shutdown(q),
      );
      return DeploymentQueue.of({
        offer: (id) => Queue.offer(q, id).pipe(Effect.asVoid),
        take: Queue.take(q),
      });
    }),
  );
