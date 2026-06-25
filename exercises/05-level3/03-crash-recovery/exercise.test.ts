import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { makeQueue } from "./exercise";

describe("L3.03 crash-recovery (visibility timeout)", () => {
  it("reclaims a job whose worker crashed (lock expired)", async () => {
    const program = Effect.gen(function* () {
      const q = yield* makeQueue(1000);
      const first = yield* q.claim(0); // acquires
      const tooSoon = yield* q.claim(500); // still locked
      const afterTimeout = yield* q.claim(2000); // lock expired -> reclaimable
      return { first, tooSoon, afterTimeout };
    });
    const r = await Effect.runPromise(program);
    expect(r.first).toBe(true);
    expect(r.tooSoon).toBe(false);
    expect(r.afterTimeout).toBe(true);
  });
});
