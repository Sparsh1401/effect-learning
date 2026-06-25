import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { runHeartbeat } from "./exercise";

describe("S.05 repeat-heartbeat", () => {
  it("beats 5 times", async () => {
    expect(await Effect.runPromise(runHeartbeat())).toBe(5);
  });
});
