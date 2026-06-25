import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { makeBuildRunner } from "./exercise";

describe("L4.01 semaphore-cap", () => {
  it("caps in-flight builds", async () => {
    const program = Effect.gen(function* () {
      const runner = yield* makeBuildRunner(3);
      yield* Effect.all(
        Array.from({ length: 20 }, (_, i) => runner.run(`dep_${i}`)),
        { concurrency: "unbounded" },
      );
      return yield* Ref.get(runner.stats);
    });

    expect((await Effect.runPromise(program)).max).toBeLessThanOrEqual(3);
  });
});
