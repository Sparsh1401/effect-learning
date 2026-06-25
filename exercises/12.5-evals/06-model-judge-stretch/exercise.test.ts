import { describe, expect, it } from "vitest";
import { Effect, Layer } from "effect";
import { FakeLLM, ModelJudgeScorer, Scorer } from "./exercise";

describe("E.06 model-judge", () => {
  it("parses and normalizes the judge score with a fake LLM", async () => {
    const layer = ModelJudgeScorer.pipe(Layer.provide(FakeLLM));
    const score = await Effect.runPromise(
      Effect.gen(function* () {
        const scorer = yield* Scorer;
        return yield* scorer.score("hello world", "hello");
      }).pipe(Effect.provide(layer)),
    );
    expect(score.value).toBe(0.8);
    expect(score.reason).toBe("good");
  });
});
