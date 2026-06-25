import { Data, Effect, Schedule } from "effect";

export class Transient extends Data.TaggedError("Transient")<{}> {}
export class Fatal extends Data.TaggedError("Fatal")<{}> {}
export type AppError = Transient | Fatal;

export const retryTransient = <A, R>(
  self: Effect.Effect<A, AppError, R>,
): Effect.Effect<A, AppError, R> =>
  self.pipe(
    Effect.retry({
      schedule: Schedule.recurs(5),
      while: (e) => e._tag === "Transient",
    }),
  );
