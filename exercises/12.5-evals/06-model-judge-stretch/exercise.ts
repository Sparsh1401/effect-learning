import { Context, Data, Effect, Layer } from "effect";

export interface Score {
  readonly value: number;
  readonly reason: string;
}
export class ScorerError extends Data.TaggedError("ScorerError")<{
  readonly message: string;
}> {}
export class LLMError extends Data.TaggedError("LLMError")<{}> {}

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
export class LLMClient extends Context.Tag("eval/LLMClient")<
  LLMClient,
  { readonly complete: (prompt: string) => Effect.Effect<string, LLMError> }
>() {}

// TODO: build a Scorer from the LLMClient; parse {score, reason}; value = score / 10.
export const ModelJudgeScorer: Layer.Layer<Scorer, never, LLMClient> =
  Layer.succeed(Scorer, {
    score: () => Effect.succeed({ value: 0, reason: "todo" }), // <- fix me (ignores the LLM!)
  });

// TODO: a deterministic fake returning {"score":8,"reason":"good"}.
export const FakeLLM: Layer.Layer<LLMClient> = Layer.succeed(LLMClient, {
  complete: () => Effect.succeed("{}"), // <- fix me
});
