import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { makeSinks, writeLog } from "./exercise";

describe("MCP.03 stderr-discipline", () => {
  it("routes logs away from stdout", async () => {
    const program = Effect.gen(function* () {
      const sinks = yield* makeSinks;
      yield* writeLog(sinks, "server started");
      return {
        stdout: yield* Ref.get(sinks.stdout),
        stderr: yield* Ref.get(sinks.stderr),
      };
    });

    expect(await Effect.runPromise(program)).toEqual({
      stdout: [],
      stderr: ["server started"],
    });
  });
});
