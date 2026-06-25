import { Context, Data, Effect, Layer } from "effect";

export class RepoError extends Data.TaggedError("RepoError")<{
  readonly cause: string;
}> {}
export class Store extends Context.Tag("app/Store")<
  Store,
  { readonly get: (id: string) => Effect.Effect<string, RepoError> }
>() {}

// TODO: read the store.
export const fetchOrFail = (
  id: string,
): Effect.Effect<string, RepoError, Store> =>
  Effect.fail(new RepoError({ cause: "todo" })); // <- fix me

// TODO: a working layer (returns `value:<id>`).
export const WorkingStore: Layer.Layer<Store> = Layer.succeed(Store, {
  get: () => Effect.fail(new RepoError({ cause: "todo" })),
}); // <- fix me

// TODO: a broken layer (always RepoError).
export const BrokenStore: Layer.Layer<Store> = Layer.succeed(Store, {
  get: (id) => Effect.succeed(`value:${id}`),
}); // <- fix me (this is backwards!)
