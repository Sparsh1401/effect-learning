import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { runAgent, type Model } from "./exercise";

describe("A.03 step-limit", () => {
  it("fails when the model never finalizes", async () => {
    const model: Model = { decide: Effect.succeed({ type: "continue" }) };
    const exit = await Effect.runPromiseExit(runAgent(model, 3));
    expect(Exit.isFailure(exit)).toBe(true);
  });
});
