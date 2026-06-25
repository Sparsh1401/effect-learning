import { Effect, Ref } from "effect";

export interface RunStats {
  readonly total: number;
  readonly passed: number;
  readonly sumScore: number;
}

// TODO: fold the scores into RunStats via a Ref. passed = count of score >= threshold.
export const aggregate = (
  scores: ReadonlyArray<number>,
  threshold: number,
): Effect.Effect<RunStats> =>
  Effect.succeed({ total: 0, passed: 0, sumScore: 0 }); // <- fix me
