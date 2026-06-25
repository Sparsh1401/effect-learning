import { describe, expect, it } from "vitest";
import { Effect, Exit, Ref } from "effect";
import { Fatal, Transient, retryTransient } from "./exercise";

describe("S.03 whileInput-gate", () => {
  it("retries Transient to success", async () => {
    const out = await Effect.runPromise(
      Effect.gen(function* () {
        const calls = yield* Ref.make(0);
        const eff = Effect.gen(function* () {
          const n = yield* Ref.updateAndGet(calls, (x) => x + 1);
          if (n < 3) return yield* Effect.fail(new Transient());
          return n;
        });
        return {
          value: yield* retryTransient(eff),
          calls: yield* Ref.get(calls),
        };
      }),
    );
    expect(out).toEqual({ value: 3, calls: 3 });
  });
  it("fails Fatal immediately (1 run)", async () => {
    const calls = { n: 0 };
    const eff = Effect.gen(function* () {
      calls.n += 1;
      return yield* Effect.fail(new Fatal());
    });
    const exit = await Effect.runPromiseExit(retryTransient(eff));
    expect(Exit.isFailure(exit)).toBe(true);
    expect(calls.n).toBe(1);
  });
});
