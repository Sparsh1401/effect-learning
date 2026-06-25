import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import {
  resumeAgent,
  type Model,
  type SessionEvent,
  type SessionStore,
  type Tools,
} from "./exercise";

describe("A.06 durable-session-stretch", () => {
  it("does not repeat already persisted tool calls", async () => {
    const program = Effect.gen(function* () {
      const calls = yield* Ref.make(0);
      const saved: ReadonlyArray<SessionEvent> = [
        { type: "toolCall", name: "lookup", input: "dep_1" },
        { type: "toolResult", name: "lookup", output: "READY" },
      ];
      const store: SessionStore = {
        load: () => Effect.succeed(saved),
        save: () => Effect.void,
      };
      const model: Model = {
        decide: (history) =>
          Effect.succeed(
            history.some((event) => event.type === "toolResult")
              ? { type: "final", text: "deployment is READY" }
              : { type: "tool", name: "lookup", input: "dep_1" },
          ),
      };
      const tools: Tools = {
        lookup: () => Ref.update(calls, (n) => n + 1).pipe(Effect.as("READY")),
      };

      const text = yield* resumeAgent("s1", store, model, tools);
      return { text, calls: yield* Ref.get(calls) };
    });

    expect(await Effect.runPromise(program)).toEqual({
      text: "deployment is READY",
      calls: 0,
    });
  });
});
