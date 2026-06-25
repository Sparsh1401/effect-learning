import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { makeState, reconcile } from "./exercise";

describe("IaC.02 resource-finalize", () => {
  it("destroys resources removed from declaration", async () => {
    const program = Effect.gen(function* () {
      const state = yield* makeState(["old", "keep"]);
      yield* reconcile(state, ["keep", "new"]);
      const out = yield* Ref.get(state);
      return { active: [...out.active].sort(), destroyed: out.destroyed };
    });

    expect(await Effect.runPromise(program)).toEqual({
      active: ["keep", "new"],
      destroyed: ["old"],
    });
  });
});
