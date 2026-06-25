import { Data, Effect, HashMap, Ref } from "effect";
import { NoSuchElementException } from "effect/Cause";

export class NotFound extends Data.TaggedError("NotFound")<{
  readonly key: string;
}> { }

export interface Store<V> {
  readonly set: (key: string, value: V) => Effect.Effect<void>;
  readonly get: (key: string) => Effect.Effect<V, NotFound>;
  readonly update: (
    key: string,
    f: (v: V) => V,
  ) => Effect.Effect<void, NotFound>;
  readonly size: Effect.Effect<number>;
}

// TODO: allocate a Ref<HashMap<string, V>> and implement the four operations.
export const makeStore = <V>(): Effect.Effect<Store<V>> =>
  Effect.gen(function* () {
    const store = yield* Ref.make(HashMap.empty<string, V>());
    const get = (key: string): Effect.Effect<V, NotFound> =>
      Ref.get(store).pipe(
        Effect.flatMap((a) => HashMap.get(a, key)),
        Effect.catchTag("NoSuchElementException", () =>
          Effect.fail(new NotFound({ key })),
        ),
      );
    return {
      set: (key: string, value: V) =>
        Ref.update(store, (a) => HashMap.set(a, key, value)),
      get,
      update: (key, f) =>
        get(key).pipe(
          Effect.flatMap((v) =>
            Ref.update(store, (m) => HashMap.set(m, key, f(v))),
          ),
        ),
      size: Ref.get(store).pipe(Effect.map(HashMap.size)),
    };
  });
