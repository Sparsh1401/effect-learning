import { Effect, Ref } from "effect";

export interface Job {
  readonly claim: Effect.Effect<boolean>;
}

export const makeJob: Effect.Effect<Job> = Effect.gen(function* () {
  const claimed = yield* Ref.make(false);

  // Ref.modify is a single atomic step: exactly one caller flips false -> true and
  // sees `!taken === true`; everyone else sees `taken === true` and returns false.
  const claim = Ref.modify(claimed, (taken) => [!taken, true] as const);

  return { claim };
});
