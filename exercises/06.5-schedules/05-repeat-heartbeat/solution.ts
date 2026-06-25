import { Effect, Ref, Schedule } from "effect";

export const runHeartbeat = (): Effect.Effect<number> =>
  Effect.gen(function* () {
    const beats = yield* Ref.make(0);
    yield* Ref.update(beats, (n) => n + 1).pipe(
      Effect.repeat(Schedule.recurs(4)),
    );
    return yield* Ref.get(beats);
  });
