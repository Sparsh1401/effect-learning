import { Effect, Ref, Schedule } from "effect";

// TODO: stop at the SHORTER schedule (recurs(2)).
export const both = Schedule.union(Schedule.recurs(2), Schedule.recurs(5)); // <- fix me

// TODO: stop at the LONGER schedule (recurs(5)).
export const either = Schedule.intersect(
  Schedule.recurs(2),
  Schedule.recurs(5),
); // <- fix me

// Given: drives a schedule and counts executions.
export const countRuns = (
  schedule: Schedule.Schedule<unknown, unknown>,
): Effect.Effect<number> =>
  Effect.gen(function* () {
    const calls = yield* Ref.make(0);
    yield* Ref.update(calls, (n) => n + 1).pipe(Effect.repeat(schedule));
    return yield* Ref.get(calls);
  });
