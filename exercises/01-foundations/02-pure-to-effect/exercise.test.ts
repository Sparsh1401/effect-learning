import { describe, expect, it } from "vitest";
import { Cause, Effect, Exit } from "effect";
import { fetchUserName, parseJson } from "./exercise";

const failureTag = async (eff: Effect.Effect<unknown, { _tag: string }>) => {
  const exit = await Effect.runPromiseExit(eff);
  return Exit.isFailure(exit) ? Cause.failureOption(exit.cause) : undefined;
};

describe("02 pure-to-effect", () => {
  it("parses valid json", async () => {
    expect(await Effect.runPromise(parseJson('{"a":1}'))).toEqual({ a: 1 });
  });
  it("fails JsonParseError on bad json", async () => {
    const f = await failureTag(parseJson("{not json"));
    expect((f as any)?.value?._tag).toBe("JsonParseError");
  });
  it("returns a name for a normal user", async () => {
    expect(await Effect.runPromise(fetchUserName("42"))).toBe("user-42");
  });
  it("fails UserNotFound for ghost", async () => {
    const f = await failureTag(fetchUserName("ghost"));
    expect((f as any)?.value?._tag).toBe("UserNotFound");
  });
  it("fails LookupFailed for explode", async () => {
    const f = await failureTag(fetchUserName("explode"));
    expect((f as any)?.value?._tag).toBe("LookupFailed");
  });
});
