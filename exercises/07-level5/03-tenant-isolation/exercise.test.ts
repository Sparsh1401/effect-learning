import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { getDeploymentForOrg, RepoLive } from "./exercise";

describe("L5.03 tenant-isolation", () => {
  it("allows same-org reads", async () => {
    const deployment = await Effect.runPromise(
      getDeploymentForOrg("org_a", "dep_a").pipe(Effect.provide(RepoLive)),
    );
    expect(deployment.id).toBe("dep_a");
  });

  it("rejects cross-org reads", async () => {
    const exit = await Effect.runPromiseExit(
      getDeploymentForOrg("org_a", "dep_b").pipe(Effect.provide(RepoLive)),
    );
    expect(Exit.isFailure(exit)).toBe(true);
  });
});
