import { Effect, Ref } from "effect";

export interface DurableQueue {
  // claim the single job at logical time `now`; true if acquired
  readonly claim: (now: number) => Effect.Effect<boolean>;
  readonly ack: Effect.Effect<void>;
}

export const makeQueue = (visibilityMs: number): Effect.Effect<DurableQueue> =>
  Effect.gen(function* () {
    const claimedAt = yield* Ref.make<number | null>(null);

    const claim = (now: number): Effect.Effect<boolean> =>
      Ref.modify(claimedAt, (at) => {
        // TODO: if the holder crashed (claim older than visibilityMs), allow reclaim.
        if (at === null) return [true, now] as const;
        return [false, at] as const; // never reclaims — a dead worker locks the job forever
      });

    const ack = Ref.set(claimedAt, null);
    return { claim, ack };
  });
