import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { tracedDeploy } from "./exercise";

describe("L5.06 trace-deployment", () => {
  it("emits a deploy span with the id annotated and a nested build span", async () => {
    const t = await Effect.runPromise(tracedDeploy("dep_42"));
    expect(t.deployName).toBe("deploy");
    expect(t.deploymentId).toBe("dep_42");
    expect(t.buildName).toBe("build");
    expect(t.buildParentName).toBe("deploy"); // build is a child of deploy
  });
});
