import { Data, Effect, HashMap, Ref } from "effect";

export class NotFound extends Data.TaggedError("NotFound")<{
  readonly key: string;
}> {}

export interface Store<V> {
  readonly set: (key: string, value: V) => Effect.Effect<void>;
  readonly get: (key: string) => Effect.Effect<V, NotFound>;
  readonly update: (
    key: string,
    f: (v: V) => V,
  ) => Effect.Effect<void, NotFound>;
  readonly size: Effect.Effect<number>;
}

export const makeStore = <V>(): Effect.Effect<Store<V>> =>
  Effect.gen(function* () {
    const ref = yield* Ref.make(HashMap.empty<string, V>());
    const get = (key: string): Effect.Effect<V, NotFound> =>
      Ref.get(ref).pipe(
        Effect.flatMap((m) => HashMap.get(m, key)),
        Effect.catchTag("NoSuchElementException", () =>
          Effect.fail(new NotFound({ key })),
        ),
      );
    return {
      set: (key, value) => Ref.update(ref, (m) => HashMap.set(m, key, value)),
      get,
      update: (key, f) =>
        get(key).pipe(
          Effect.flatMap((v) =>
            Ref.update(ref, (m) => HashMap.set(m, key, f(v))),
          ),
        ),
      size: Ref.get(ref).pipe(Effect.map(HashMap.size)),
    };
  });
