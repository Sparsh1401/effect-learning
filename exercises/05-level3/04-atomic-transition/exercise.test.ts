import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { CommitFailed, makeStore, type Deployment } from "./exercise";

const initial: Deployment = { status: "QUEUED", logs: [], artifactPath: null };

describe("L3.04 atomic-transition", () => {
  it("commits status + logs + artifact together on success", async () => {
    const program = Effect.gen(function* () {
      const store = yield* makeStore(initial);
      yield* store.finishBuild(["built"], "/a/1", Effect.void);
      return yield* store.get;
    });
    const d = await Effect.runPromise(program);
    expect(d).toEqual({
      status: "READY",
      logs: ["built"],
      artifactPath: "/a/1",
    });
  });

  it("rolls back fully when the commit fails (no partial write)", async () => {
    const program = Effect.gen(function* () {
      const store = yield* makeStore(initial);
      const exit = yield* Effect.exit(
        store.finishBuild(["built"], "/a/1", Effect.fail(new CommitFailed())),
      );
      return { exit, after: yield* store.get };
    });
    const r = await Effect.runPromise(program);
    expect(Exit.isFailure(r.exit)).toBe(true);
    expect(r.after).toEqual(initial); // unchanged — atomic rollback
  });
});
