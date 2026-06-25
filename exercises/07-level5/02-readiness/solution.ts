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
  Effect.gen(function* () {
    const dependency = yield* Dependency;
    const alive = yield* dependency.ping;
    if (!alive)
      return yield* Effect.fail(new DependencyDown({ name: "dependency" }));
    return "ready";
  });
