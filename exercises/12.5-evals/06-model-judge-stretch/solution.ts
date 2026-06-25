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

export const ModelJudgeScorer: Layer.Layer<Scorer, never, LLMClient> =
  Layer.effect(
    Scorer,
    Effect.gen(function* () {
      const llm = yield* LLMClient;
      return {
        score: (output, expected) =>
          Effect.gen(function* () {
            const prompt = `Rate 0-10. EXPECTED "${expected}" GOT "${output}". JSON {"score":N,"reason":"..."}`;
            const raw = yield* llm
              .complete(prompt)
              .pipe(
                Effect.mapError((e) => new ScorerError({ message: String(e) })),
              );
            const parsed = yield* Effect.try({
              try: () => JSON.parse(raw) as { score: number; reason: string },
              catch: (e) => new ScorerError({ message: `parse failed: ${e}` }),
            });
            return { value: parsed.score / 10, reason: parsed.reason };
          }),
      };
    }),
  );

export const FakeLLM: Layer.Layer<LLMClient> = Layer.succeed(LLMClient, {
  complete: () => Effect.succeed(`{"score":8,"reason":"good"}`),
});
