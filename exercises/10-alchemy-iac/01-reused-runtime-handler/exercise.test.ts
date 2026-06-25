import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { makeHandler } from "./exercise";

describe("IaC.01 reused-runtime-handler", () => {
  it("reuses one runtime across invocations", async () => {
    const log = await Effect.runPromise(Ref.make<ReadonlyArray<string>>([]));
    const handler = makeHandler(log);
    await handler.handle("a");
    await handler.handle("b");
    await handler.dispose();

    expect(await Effect.runPromise(Ref.get(log))).toEqual([
      "build",
      "a",
      "b",
      "close",
    ]);
  });
});
