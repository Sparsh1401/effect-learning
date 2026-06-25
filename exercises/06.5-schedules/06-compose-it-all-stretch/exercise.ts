import { Data, Effect, Schedule } from "effect";

export class Transient extends Data.TaggedError("Transient")<{}> {}
export class Fatal extends Data.TaggedError("Fatal")<{}> {}
export type AppError = Transient | Fatal;

// TODO: exponential("1 millis") |> jittered |> compose(recurs(maxRetries)).
export const transientBackoff = (maxRetries: number) =>
  Schedule.recurs(maxRetries); // <- fix me (no backoff/jitter yet)

// TODO: retry with transientBackoff, gated to Transient errors only.
export const runResilient = <A, R>(
  self: Effect.Effect<A, AppError, R>,
  maxRetries: number,
): Effect.Effect<A, AppError, R> =>
  self.pipe(Effect.retry({ schedule: transientBackoff(maxRetries) })); // <- fix me (no gate)
