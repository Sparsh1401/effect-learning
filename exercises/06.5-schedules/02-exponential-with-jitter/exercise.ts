import { Effect, Schedule } from "effect";

// TODO: exponential("1 millis") |> jittered |> compose(recurs(5))
export const policy = Schedule.recurs(0); // <- fix me

// TODO: retry `self` using `policy`.
export const withRetry = <A, E, R>(
  self: Effect.Effect<A, E, R>,
): Effect.Effect<A, E, R> => self; // <- fix me
