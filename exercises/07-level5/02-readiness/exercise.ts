import { Context, Data, Effect, Layer } from "effect";

export class DependencyDown extends Data.TaggedError("DependencyDown")<{
  readonly name: string;
}> {}

export class Dependency extends Context.Tag("l5/Dependency")<
  Dependency,
  { readonly ping: Effect.Effect<boolean> }
>() {}

export const HealthyDependency = Layer.succeed(Dependency, {
  ping: Effect.succeed(true),
});
export const BrokenDependency = Layer.succeed(Dependency, {
  ping: Effect.succeed(false),
});

export const makeReadiness: Effect.Effect<string, DependencyDown, Dependency> =
  // TODO: actually check Dependency.ping and fail when false.
  Effect.succeed("ready");
