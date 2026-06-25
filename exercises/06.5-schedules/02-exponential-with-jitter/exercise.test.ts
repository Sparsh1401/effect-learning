import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { withRetry } from "./exercise";

describe("S.02 exponential-with-jitter", () => {
  it("retries a flaky effect to success", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const calls = yield* Ref.make(0);
        const flaky = Effect.gen(function* () {
          const n = yield* Ref.updateAndGet(calls, (x) => x + 1);
          if (n < 4) return yield* Effect.fail("boom" as const);
          return n;
        });
        const value = yield* withRetry(flaky);
        return { value, calls: yield* Ref.get(calls) };
      }),
    );
    expect(result).toEqual({ value: 4, calls: 4 });
  });
});
