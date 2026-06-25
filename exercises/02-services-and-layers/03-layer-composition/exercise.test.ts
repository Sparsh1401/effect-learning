import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { Greeter, GreeterLive } from "./exercise";

describe("03 layer-composition", () => {
  it("greets using config, with Config hidden", async () => {
    const program = Effect.gen(function* () {
      const g = yield* Greeter;
      return yield* g.greet("Ada");
    });
    const out = await Effect.runPromise(
      program.pipe(Effect.provide(GreeterLive)),
    );
    expect(out).toBe("Hello, Ada");
  });
});
