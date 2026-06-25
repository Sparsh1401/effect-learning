import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { delegateTool, type Model } from "./exercise";

describe("A.05 subagent", () => {
  it("uses an independent subagent budget", async () => {
    const program = Effect.gen(function* () {
      const calls = yield* Ref.make(0);
      const subagent: Model = {
        decide: Ref.updateAndGet(calls, (n) => n + 1).pipe(
          Effect.map((n) =>
            n >= 2
              ? { type: "final", text: "child-done" }
              : { type: "continue" },
          ),
        ),
      };
      return yield* delegateTool(1, 2, subagent);
    });

    expect(await Effect.runPromise(program)).toBe("child-done");
  });
});
