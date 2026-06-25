import { Context, Data, Effect, Layer } from "effect";

export class RepoError extends Data.TaggedError("RepoError")<{
  readonly cause: string;
}> {}
export class Store extends Context.Tag("app/Store")<
  Store,
  { readonly get: (id: string) => Effect.Effect<string, RepoError> }
>() {}

export const fetchOrFail = (
  id: string,
): Effect.Effect<string, RepoError, Store> =>
  Effect.gen(function* () {
    const store = yield* Store;
    return yield* store.get(id);
  });

export const WorkingStore: Layer.Layer<Store> = Layer.succeed(Store, {
  get: (id) => Effect.succeed(`value:${id}`),
});

export const BrokenStore: Layer.Layer<Store> = Layer.succeed(Store, {
  get: () => Effect.fail(new RepoError({ cause: "db down" })),
});
