import { Data, Effect, Schedule } from "effect";

export class Transient extends Data.TaggedError("Transient")<{}> {}
export class Fatal extends Data.TaggedError("Fatal")<{}> {}
export type AppError = Transient | Fatal;

// TODO: retry up to 5 times, but ONLY while the error is Transient.
export const retryTransient = <A, R>(
  self: Effect.Effect<A, AppError, R>,
): Effect.Effect<A, AppError, R> =>
  self.pipe(Effect.retry({ schedule: Schedule.recurs(5) })); // <- fix me (no gate!)
