import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { makeJob } from "./exercise";

describe("L3.02 exactly-once-claim", () => {
  it("exactly one of N concurrent workers builds the job", async () => {
    const program = Effect.gen(function* () {
      const builds = yield* Ref.make(0);
      const job = yield* makeJob;
      const worker = Effect.gen(function* () {
        const won = yield* job.claim;
        if (won) yield* Ref.update(builds, (n) => n + 1);
      });
      yield* Effect.all([worker, worker, worker, worker, worker], {
        concurrency: "unbounded",
      });
      return yield* Ref.get(builds);
    });
    expect(await Effect.runPromise(program)).toBe(1);
  });
});
