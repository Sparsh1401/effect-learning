import { Effect, Ref } from "effect";

export interface Actor {
  readonly increment: Effect.Effect<void>;
  readonly get: Effect.Effect<number>;
}

export const makeActor: Effect.Effect<Actor> = Effect.gen(function* () {
  const count = yield* Ref.make(0);
  return {
    // TODO: increment the Ref atomically.
    increment: Effect.void,
    get: Ref.get(count),
  };
});
