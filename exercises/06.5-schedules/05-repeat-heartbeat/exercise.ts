import { Effect, Ref, Schedule } from "effect";

// TODO: increment a Ref, repeat on Schedule.recurs(4), return final count (5).
export const runHeartbeat = (): Effect.Effect<number> =>
  Effect.gen(function* () {
    const beats = yield* Ref.make(0);
    yield* Ref.update(beats, (n) => n + 1); // <- fix me (repeat it!)
    return yield* Ref.get(beats);
  });
