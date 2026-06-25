import { describe, expect, it } from "vitest";
import { Chunk, Effect, Fiber, Stream } from "effect";
import { makeLogRpcs } from "./exercise";

describe("RPC.02 streaming-rpc", () => {
  it("streams until terminal", async () => {
    const program = Effect.gen(function* () {
      const rpc = yield* makeLogRpcs;
      const fiber = yield* Effect.fork(Stream.runCollect(rpc.TailLogs()));
      yield* rpc.publish({ text: "install", terminal: false });
      yield* rpc.publish({ text: "ready", terminal: true });
      const lines = yield* Fiber.join(fiber);
      return Chunk.toArray(lines).map((line) => line.text);
    });

    expect(await Effect.runPromise(program)).toEqual(["install", "ready"]);
  });
});
