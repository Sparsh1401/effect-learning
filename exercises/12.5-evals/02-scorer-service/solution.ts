import { Context, Data, Effect, Layer } from "effect";

export interface Score {
  readonly value: number;
  readonly reason: string;
}
export class ScorerError extends Data.TaggedError("ScorerError")<{
  readonly message: string;
}> {}
export interface ScorerService {
  readonly score: (
    output: string,
    expected: string,
  ) => Effect.Effect<Score, ScorerError>;
}
export class Scorer extends Context.Tag("eval/Scorer")<
  Scorer,
  ScorerService
>() {}

export const ExactMatchScorer: Layer.Layer<Scorer> = Layer.succeed(Scorer, {
  score: (output, expected) =>
    Effect.succeed({
      value: output.trim() === expected.trim() ? 1.0 : 0.0,
      reason: "exact string match",
    }),
});

export const scoreOne = (
  output: string,
  expected: string,
): Effect.Effect<Score, ScorerError, Scorer> =>
  Effect.gen(function* () {
    const scorer = yield* Scorer;
    return yield* scorer.score(output, expected);
  });
