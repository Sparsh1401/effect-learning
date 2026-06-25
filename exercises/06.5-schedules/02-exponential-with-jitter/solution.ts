import { Effect, Schedule } from "effect";

export const policy = Schedule.exponential("1 millis").pipe(
  Schedule.jittered,
  Schedule.compose(Schedule.recurs(5)),
);

export const withRetry = <A, E, R>(
  self: Effect.Effect<A, E, R>,
): Effect.Effect<A, E, R> => self.pipe(Effect.retry({ schedule: policy }));
