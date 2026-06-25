import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { runAgent, type Model, type ToolRegistry } from "./exercise";

describe("A.01 agent-loop", () => {
  it("calls one tool and then finalizes", async () => {
    const model: Model = {
      decide: (messages) =>
        Effect.succeed(
          messages.some((m) => m.role === "tool")
            ? { type: "final", text: `final:${messages.at(-1)?.content}` }
            : { type: "tool", name: "lookup", input: "dep_1" },
        ),
    };
    const tools: ToolRegistry = {
      lookup: { run: (input) => Effect.succeed(`ready:${input}`) },
    };

    expect(
      await Effect.runPromise(
        runAgent(model, tools, [{ role: "user", content: "status?" }]),
      ),
    ).toBe("final:ready:dep_1");
  });
});
