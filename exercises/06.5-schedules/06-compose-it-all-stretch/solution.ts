import { Data, Effect, Schedule } from "effect";

export class Transient extends Data.TaggedError("Transient")<{}> {}
export class Fatal extends Data.TaggedError("Fatal")<{}> {}
export type AppError = Transient | Fatal;

export const transientBackoff = (maxRetries: number) =>
  Schedule.exponential("1 millis").pipe(
    Schedule.jittered,
    Schedule.compose(Schedule.recurs(maxRetries)),
  );

export const runResilient = <A, R>(
  self: Effect.Effect<A, AppError, R>,
  maxRetries: number,
): Effect.Effect<A, AppError, R> =>
  self.pipe(
    Effect.retry({
      schedule: transientBackoff(maxRetries),
      while: (e) => e._tag === "Transient",
    }),
  );
