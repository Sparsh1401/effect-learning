import { describe, expect, it } from "vitest";
import { DeploymentId, ProjectId, makeDeployment } from "./exercise";

describe("L1.01 model-domain", () => {
  it("creates a fresh QUEUED deployment", () => {
    const d = makeDeployment(DeploymentId("dep_1"), ProjectId("prj_1"), 1000);
    expect(d).toEqual({
      id: "dep_1",
      projectId: "prj_1",
      status: "QUEUED",
      createdAt: 1000,
      logs: [],
      artifactPath: null,
    });
  });
});
