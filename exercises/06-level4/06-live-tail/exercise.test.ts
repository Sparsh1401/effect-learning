import { describe, expect, it } from "vitest";
import { Chunk, Effect, Fiber, Stream } from "effect";
import { makeLogHub, publish, tail } from "./exercise";

describe("L4.06 live-tail", () => {
  it("streams lines until the terminal line", async () => {
    const program = Effect.gen(function* () {
      const hub = yield* makeLogHub;
      const fiber = yield* Effect.fork(Stream.runCollect(tail(hub)));
      yield* publish(hub, { message: "install", terminal: false });
      yield* publish(hub, { message: "build", terminal: false });
      yield* publish(hub, { message: "ready", terminal: true });
      const lines = yield* Fiber.join(fiber);
      return Chunk.toArray(lines).map((line) => line.message);
    });

    expect(await Effect.runPromise(program)).toEqual([
      "install",
      "build",
      "ready",
    ]);
  });
});
