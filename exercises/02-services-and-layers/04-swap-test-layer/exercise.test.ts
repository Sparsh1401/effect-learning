import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { notifyDeploymentReady, SentBox, TestMailerLive } from "./exercise";

describe("04 swap-test-layer", () => {
  it("records the mail that would be sent", async () => {
    const program = Effect.gen(function* () {
      yield* notifyDeploymentReady("ada@x.dev", "dep_1");
      const box = yield* SentBox;
      return yield* Ref.get(box);
    });
    const sent = await Effect.runPromise(
      program.pipe(Effect.provide(TestMailerLive)),
    );
    expect(sent).toEqual([
      { to: "ada@x.dev", body: "Deployment dep_1 is READY" },
    ]);
  });
});
