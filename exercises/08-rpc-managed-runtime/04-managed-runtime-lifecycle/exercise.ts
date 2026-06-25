import { Context, Effect, Layer, ManagedRuntime, Ref } from "effect";

export type Log = Ref.Ref<ReadonlyArray<string>>;

export class Resource extends Context.Tag("rpc/Resource")<
  Resource,
  { readonly touch: Effect.Effect<void> }
>() {}

const ResourceLive = (log: Log): Layer.Layer<Resource> =>
  Layer.scoped(
    Resource,
    Effect.succeed(
      Resource.of({ touch: Ref.update(log, (lines) => [...lines, "touch"]) }),
    ),
  ); // TODO: acquire/release with open/close logging.

export const makeAppRuntime = (log: Log) =>
  ManagedRuntime.make(ResourceLive(log));
