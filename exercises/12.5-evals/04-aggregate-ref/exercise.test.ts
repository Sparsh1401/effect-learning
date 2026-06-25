import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { aggregate } from "./exercise";

describe("E.04 aggregate-ref", () => {
  it("counts passes and sums scores", async () => {
    const stats = await Effect.runPromise(aggregate([1, 0.9, 0.5, 0.2], 0.8));
    expect(stats).toEqual({ total: 4, passed: 2, sumScore: 2.6 });
  });
});
