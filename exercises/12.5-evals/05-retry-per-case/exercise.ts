import { Data, Effect, Schedule } from "effect";

export class LLMError extends Data.TaggedError("LLMError")<{}> {}
export class Refusal extends Data.TaggedError("Refusal")<{}> {}
export type CaseError = LLMError | Refusal;

// TODO: retry up to 3 times, but only while the error is LLMError.
export const runCaseSafely = <A, R>(
  runAgent: Effect.Effect<A, CaseError, R>,
): Effect.Effect<A, CaseError, R> =>
  runAgent.pipe(Effect.retry({ schedule: Schedule.recurs(3) })); // <- fix me (no gate)
