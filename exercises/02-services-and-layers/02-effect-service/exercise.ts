import { Effect, Ref } from "effect";

// TODO: define Counter via Effect.Service with a Ref-backed default impl.
export class Counter extends Effect.Service<Counter>()("Counter", {
  effect: Effect.gen(function* () {
    // TODO: allocate a Ref and return { increment, value }
    return {
      increment: Effect.succeed(-1),
      value: Effect.succeed(-1),
    };
  }),
}) {}

// TODO: increment twice, return the value.
export const bumpTwice: Effect.Effect<number, never, Counter> =
  Effect.succeed(-1); // <- fix me
