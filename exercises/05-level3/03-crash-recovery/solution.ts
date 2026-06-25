import { Effect, Ref } from "effect";

export interface DurableQueue {
  readonly claim: (now: number) => Effect.Effect<boolean>;
  readonly ack: Effect.Effect<void>;
}

export const makeQueue = (visibilityMs: number): Effect.Effect<DurableQueue> =>
  Effect.gen(function* () {
    const claimedAt = yield* Ref.make<number | null>(null);

    // Reclaim when the job is free OR the previous claim has aged past the
    // visibility timeout (the worker is assumed dead).
    const claim = (now: number): Effect.Effect<boolean> =>
      Ref.modify(claimedAt, (at) => {
        if (at === null || now - at >= visibilityMs)
          return [true, now] as const;
        return [false, at] as const;
      });

    const ack = Ref.set(claimedAt, null);
    return { claim, ack };
  });
