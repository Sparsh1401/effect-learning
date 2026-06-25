import { Effect, Ref } from "effect";

export interface Actor {
  readonly increment: Effect.Effect<void>;
  readonly get: Effect.Effect<number>;
}

export const makeActor: Effect.Effect<Actor> = Effect.gen(function* () {
  const count = yield* Ref.make(0);
  return {
    increment: Ref.update(count, (n) => n + 1),
    get: Ref.get(count),
  };
});
