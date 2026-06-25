import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { both, countRuns, either } from "./exercise";

describe("S.04 intersect-vs-union", () => {
  it("intersect stops at the shorter (3 runs)", async () => {
    expect(await Effect.runPromise(countRuns(both))).toBe(3);
  });
  it("union stops at the longer (6 runs)", async () => {
    expect(await Effect.runPromise(countRuns(either))).toBe(6);
  });
});
