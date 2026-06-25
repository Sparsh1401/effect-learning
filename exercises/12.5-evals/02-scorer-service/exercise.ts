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

// TODO: 1.0 on trimmed-equal, else 0.0.
export const ExactMatchScorer: Layer.Layer<Scorer> = Layer.succeed(Scorer, {
  score: () => Effect.succeed({ value: 0, reason: "todo" }), // <- fix me
});

// TODO: read the Scorer tag and score.
export const scoreOne = (
  output: string,
  expected: string,
): Effect.Effect<Score, ScorerError, Scorer> =>
  Effect.succeed({ value: 0, reason: "todo" }); // <- fix me
