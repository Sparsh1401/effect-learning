import { describe, expect, it } from "vitest";
import { Effect, Exit, Ref } from "effect";
import { LLMError, Refusal, runCaseSafely } from "./exercise";

describe("E.05 retry-per-case", () => {
  it("retries LLMError to success", async () => {
    const out = await Effect.runPromise(
      Effect.gen(function* () {
        const calls = yield* Ref.make(0);
        const agent = Effect.gen(function* () {
          const n = yield* Ref.updateAndGet(calls, (x) => x + 1);
          if (n < 3) return yield* Effect.fail(new LLMError());
          return "ok";
        });
        return {
          value: yield* runCaseSafely(agent),
          calls: yield* Ref.get(calls),
        };
      }),
    );
    expect(out).toEqual({ value: "ok", calls: 3 });
  });
  it("does not retry Refusal", async () => {
    const calls = { n: 0 };
    const agent = Effect.gen(function* () {
      calls.n += 1;
      return yield* Effect.fail(new Refusal());
    });
    const exit = await Effect.runPromiseExit(runCaseSafely(agent));
    expect(Exit.isFailure(exit)).toBe(true);
    expect(calls.n).toBe(1);
  });
});
