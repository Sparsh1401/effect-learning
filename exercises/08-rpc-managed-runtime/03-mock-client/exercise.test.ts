import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { DeploymentClient, deploymentStatusSummary } from "./exercise";

describe("RPC.03 mock-client", () => {
  it("tests client code with a fake RPC client", async () => {
    const fake = DeploymentClient.of({
      getDeployment: (id) => Effect.succeed({ id, status: "READY" }),
    });

    const out = await Effect.runPromise(
      deploymentStatusSummary("dep_1").pipe(
        Effect.provideService(DeploymentClient, fake),
      ),
    );
    expect(out).toBe("dep_1:READY");
  });
});
