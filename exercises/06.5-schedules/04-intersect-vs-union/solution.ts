import { Effect, Ref, Schedule } from "effect";

export const both = Schedule.intersect(Schedule.recurs(2), Schedule.recurs(5));
export const either = Schedule.union(Schedule.recurs(2), Schedule.recurs(5));

export const countRuns = (
  schedule: Schedule.Schedule<unknown, unknown>,
): Effect.Effect<number> =>
  Effect.gen(function* () {
    const calls = yield* Ref.make(0);
    yield* Ref.update(calls, (n) => n + 1).pipe(Effect.repeat(schedule));
    return yield* Ref.get(calls);
  });
