import { describe, expect, it } from "vitest";
import { Effect, Exit, Ref } from "effect";
import { Fatal, Transient, runResilient } from "./exercise";

describe("S.06 compose-it-all", () => {
  it("exhausts transient at maxRetries + 1 runs", async () => {
    const count = await Effect.runPromise(
      Effect.gen(function* () {
        const calls = yield* Ref.make(0);
        const eff = Effect.gen(function* () {
          yield* Ref.update(calls, (n) => n + 1);
          return yield* Effect.fail(new Transient());
        });
        yield* Effect.exit(runResilient(eff, 3));
        return yield* Ref.get(calls);
      }),
    );
    expect(count).toBe(4);
  });
  it("stops Fatal at 1 run", async () => {
    const calls = { n: 0 };
    const eff = Effect.gen(function* () {
      calls.n += 1;
      return yield* Effect.fail(new Fatal());
    });
    const exit = await Effect.runPromiseExit(runResilient(eff, 3));
    expect(Exit.isFailure(exit)).toBe(true);
    expect(calls.n).toBe(1);
  });
});
