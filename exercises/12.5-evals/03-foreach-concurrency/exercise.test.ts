import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { runAll } from "./exercise";

describe("E.03 foreach-concurrency", () => {
  it("runs with bounded concurrency of 5 and preserves order", async () => {
    const out = await Effect.runPromise(
      Effect.gen(function* () {
        const active = yield* Ref.make(0);
        const peak = yield* Ref.make(0);
        const runCase = (n: number) =>
          Effect.gen(function* () {
            const now = yield* Ref.updateAndGet(active, (x) => x + 1);
            yield* Ref.update(peak, (m) => Math.max(m, now));
            yield* Effect.sleep("10 millis");
            yield* Ref.update(active, (x) => x - 1);
            return n * 10;
          });
        const results = yield* runAll([1, 2, 3, 4, 5], runCase);
        return { results, peak: yield* Ref.get(peak) };
      }),
    );
    expect(out.results).toEqual([10, 20, 30, 40, 50]); // order preserved
    expect(out.peak).toBe(5); // all 5 ran in parallel -> stub's concurrency:1 fails here
  });
});
