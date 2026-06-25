import { describe, expect, it } from "vitest";
import { Effect, Exit, Ref } from "effect";
import { runWithTimeout } from "./exercise";

describe("L4.03 timeout-cleanup", () => {
  it("times out and releases the scoped resource", async () => {
    const program = Effect.gen(function* () {
      const log = yield* Ref.make<ReadonlyArray<string>>([]);
      const exit = yield* Effect.exit(runWithTimeout(log));
      return { failed: Exit.isFailure(exit), log: yield* Ref.get(log) };
    });

    expect(await Effect.runPromise(program)).toEqual({
      failed: true,
      log: ["open", "close"],
    });
  });
});
