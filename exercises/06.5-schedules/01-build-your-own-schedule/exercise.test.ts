import { describe, expect, it } from "vitest";
import { compose, recurs, spaced } from "./exercise";

describe("S.01 build-your-own-schedule", () => {
  it("recurs continues then stops", () => {
    expect(recurs(2).step(null, 0)).toEqual({
      _tag: "Continue",
      delay: 0,
      output: 0,
    });
    expect(recurs(2).step(null, 1)).toEqual({
      _tag: "Continue",
      delay: 0,
      output: 1,
    });
    expect(recurs(2).step(null, 2)).toEqual({ _tag: "Stop" });
  });
  it("spaced always waits ms", () => {
    expect(spaced(50).step(null, 3)).toEqual({
      _tag: "Continue",
      delay: 50,
      output: 3,
    });
  });
  it("compose stops when left stops", () => {
    const s = compose(recurs(1), spaced(10));
    expect(s.step(null, 0)._tag).toBe("Continue");
    expect(s.step(null, 1)._tag).toBe("Stop");
  });
});
