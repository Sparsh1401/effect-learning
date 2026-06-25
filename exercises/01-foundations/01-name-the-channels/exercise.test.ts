import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import {
  Boom,
  Greeter,
  failWithBoom,
  greetFromContext,
  succeedFortyTwo,
} from "./exercise";

describe("01 name-the-channels", () => {
  it("succeeds with 42", async () => {
    expect(await Effect.runPromise(succeedFortyTwo)).toBe(42);
  });

  it("fails with a Boom", async () => {
    const exit = await Effect.runPromiseExit(failWithBoom);
    expect(Exit.isFailure(exit)).toBe(true);
  });

  it("reads the Greeter from context", async () => {
    const out = await Effect.runPromise(
      greetFromContext.pipe(
        Effect.provideService(Greeter, { greet: (n) => `Hi ${n}` }),
      ),
    );
    expect(out).toBe("Hi Effect");
    void Boom;
  });
});
