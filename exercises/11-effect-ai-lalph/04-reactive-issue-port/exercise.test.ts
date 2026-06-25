import { describe, expect, it } from "vitest";
import { Chunk, Effect, Fiber, Ref, Stream } from "effect";
import { IssueFetchError, makeIssuePort, type IssueAdapter } from "./exercise";

describe("AI.04 reactive-issue-port", () => {
  it("survives a failed refresh and publishes later changes", async () => {
    const program = Effect.gen(function* () {
      const attempts = yield* Ref.make(0);
      const adapter: IssueAdapter = {
        issues: Ref.updateAndGet(attempts, (n) => n + 1).pipe(
          Effect.flatMap((n) =>
            n === 1
              ? Effect.fail(new IssueFetchError())
              : Effect.succeed([{ id: "i1", title: "ship it" }]),
          ),
        ),
      };
      const port = yield* makeIssuePort(adapter);
      const fiber = yield* Effect.fork(
        Stream.runCollect(port.changes.pipe(Stream.take(1))),
      );
      yield* port.refresh;
      yield* port.refresh;
      const chunks = yield* Fiber.join(fiber);
      return Chunk.toArray(chunks)[0]?.map((issue) => issue.id);
    });

    expect(await Effect.runPromise(program)).toEqual(["i1"]);
  });
});
