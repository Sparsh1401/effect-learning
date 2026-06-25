import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { orchestrate } from "./exercise";

describe("AI.03 deferred-handoff", () => {
  it("waits until the chooseTask tool completes the deferred", async () => {
    const out = await Effect.runPromise(
      orchestrate((tool) =>
        Effect.sleep("5 millis").pipe(
          Effect.zipRight(tool.chooseTask("task_7")),
        ),
      ),
    );
    expect(out).toBe("task_7");
  });
});
