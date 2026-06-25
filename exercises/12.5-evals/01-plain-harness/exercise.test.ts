import { describe, expect, it } from "vitest";
import { runEval, type Case } from "./exercise";

describe("E.01 plain-harness", () => {
  it("scores and averages", () => {
    const dataset: Case[] = [
      { input: "a", expected: "A" },
      { input: "b", expected: "X" },
    ];
    const agent = (i: string) => i.toUpperCase();
    const exact = (o: string, e: string) => (o === e ? 1 : 0);
    const { results, avg } = runEval(dataset, agent, exact);
    expect(results.map((r) => r.score)).toEqual([1, 0]);
    expect(avg).toBe(0.5);
  });
});
