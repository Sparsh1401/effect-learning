import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { makeAppRuntime, Resource } from "./exercise";

describe("RPC.04 managed-runtime-lifecycle", () => {
  it("disposes scoped resources", async () => {
    const log = await Effect.runPromise(Ref.make<ReadonlyArray<string>>([]));
    const runtime = makeAppRuntime(log);

    await runtime.runPromise(
      Effect.gen(function* () {
        const resource = yield* Resource;
        yield* resource.touch;
      }),
    );
    await runtime.dispose();

    expect(await Effect.runPromise(Ref.get(log))).toEqual([
      "open",
      "touch",
      "close",
    ]);
  });
});
