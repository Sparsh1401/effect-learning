import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { makeDirectClient, makeHandlers } from "./exercise";

describe("RPC.01 define-and-serve", () => {
  it("round-trips typed success and typed failure", async () => {
    const client = makeDirectClient(makeHandlers(new Set(["p1"])));
    const ok = await Effect.runPromise(
      client.CreateDeployment({ projectId: "p1" }),
    );
    const missing = await Effect.runPromiseExit(
      client.CreateDeployment({ projectId: "ghost" }),
    );

    expect(ok).toEqual({ id: "dep_p1", projectId: "p1" });
    expect(Exit.isFailure(missing)).toBe(true);
  });
});
