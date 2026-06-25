import { Effect, Ref } from "effect";

export class Counter extends Effect.Service<Counter>()("Counter", {
  effect: Effect.gen(function* () {
    const ref = yield* Ref.make(0);
    return {
      increment: Ref.updateAndGet(ref, (n) => n + 1),
      value: Ref.get(ref),
    };
  }),
}) {}

export const bumpTwice: Effect.Effect<number, never, Counter> = Effect.gen(
  function* () {
    const counter = yield* Counter;
    yield* counter.increment;
    yield* counter.increment;
    return yield* counter.value;
  },
);
