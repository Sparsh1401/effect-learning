import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { DeploymentQueue, InMemoryDeploymentQueue } from "./exercise";

describe("L2.03 inmemory-queue", () => {
  it("is FIFO", async () => {
    const program = Effect.gen(function* () {
      const q = yield* DeploymentQueue;
      yield* q.offer("a");
      yield* q.offer("b");
      yield* q.offer("c");
      return [yield* q.take, yield* q.take, yield* q.take];
    });
    expect(
      await Effect.runPromise(
        program.pipe(Effect.provide(InMemoryDeploymentQueue)),
      ),
    ).toEqual(["a", "b", "c"]);
  });
});
