import { Effect, Ref } from "effect";

export interface Job {
  // resolves true if THIS caller acquired the job, false if someone else already did
  readonly claim: Effect.Effect<boolean>;
}

export const makeJob: Effect.Effect<Job> = Effect.gen(function* () {
  const claimed = yield* Ref.make(false);

  // TODO: this read-then-write is NOT atomic. Under concurrency, several callers
  // read `false` before anyone writes `true`, so several "win" the same job.
  // Replace it with a single atomic Ref.modify.
  const claim: Effect.Effect<boolean> = Effect.gen(function* () {
    const taken = yield* Ref.get(claimed);
    yield* Effect.yieldNow(); // a realistic scheduling gap between read and write
    if (taken) return false;
    yield* Ref.set(claimed, true);
    return true;
  });

  return { claim };
});
