import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { runBudgeted, type Model } from "./exercise";

describe("AI.02 budgeted-run", () => {
  it("fails when token budget is exceeded", async () => {
    const model: Model = {
      decide: Effect.succeed({ type: "continue", tokenCost: 10 }),
    };
    const exit = await Effect.runPromiseExit(runBudgeted(model, 5, 3));
    expect(Exit.isFailure(exit)).toBe(true);
  });
});
