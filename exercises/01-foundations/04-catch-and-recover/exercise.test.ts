import { describe, expect, it } from "vitest";
import { Cause, Effect, Exit } from "effect";
import { handle } from "./exercise";

describe("04 catch-and-recover", () => {
  it("maps success", async () => {
    expect(await Effect.runPromise(handle(3))).toBe("ok:3");
  });
  it("recovers Transient", async () => {
    expect(await Effect.runPromise(handle(4))).toBe("recovered");
  });
  it("propagates Fatal", async () => {
    const exit = await Effect.runPromiseExit(handle(-1));
    expect(Exit.isFailure(exit)).toBe(true);
    const f = Exit.isFailure(exit)
      ? Cause.failureOption(exit.cause)
      : undefined;
    expect((f as any)?.value?._tag).toBe("Fatal");
  });
});
