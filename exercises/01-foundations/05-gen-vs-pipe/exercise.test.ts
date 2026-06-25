import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { summaryGen, summaryPipe } from "./exercise";

describe("05 gen-vs-pipe", () => {
  it("gen produces the summary", async () => {
    expect(await Effect.runPromise(summaryGen("7"))).toEqual({
      name: "user-7",
      orderCount: 2,
    });
  });
  it("pipe produces the same summary", async () => {
    expect(await Effect.runPromise(summaryPipe("7"))).toEqual({
      name: "user-7",
      orderCount: 2,
    });
  });
});
