import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { makeCachedTool, ToolFailed } from "./exercise";

describe("MCP.04 cached-tool", () => {
  it("caches failures briefly, then retries", async () => {
    const program = Effect.gen(function* () {
      const calls = yield* Ref.make(0);
      const tool = yield* makeCachedTool(
        () =>
          Ref.updateAndGet(calls, (n) => n + 1).pipe(
            Effect.flatMap((n) =>
              n === 1
                ? Effect.fail(new ToolFailed({ reason: "flaky" }))
                : Effect.succeed("ok"),
            ),
          ),
        1_000,
        100,
      );
      yield* tool.call("docs", 0).pipe(Effect.ignore);
      yield* tool.call("docs", 50).pipe(Effect.ignore);
      const result = yield* tool.call("docs", 150);
      return { result, calls: yield* Ref.get(calls) };
    });

    expect(await Effect.runPromise(program)).toEqual({
      result: "ok",
      calls: 2,
    });
  });
});
