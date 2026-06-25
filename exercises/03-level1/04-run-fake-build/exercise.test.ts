import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import {
  type Builder,
  BuildFailed,
  type Deployment,
  runBuild,
} from "./exercise";

const queued: Deployment = {
  id: "d1",
  status: "QUEUED",
  logs: [],
  artifactPath: null,
};
const okBuilder: Builder = {
  run: (d) => Effect.succeed({ logs: ["built"], artifactPath: `/a/${d.id}` }),
};
const failBuilder: Builder = {
  run: () => Effect.fail(new BuildFailed({ reason: "x", logs: ["oops"] })),
};

describe("L1.04 run-fake-build", () => {
  it("READY on success with artifact + logs", async () => {
    const out = await Effect.runPromise(runBuild(queued, okBuilder));
    expect(out.status).toBe("READY");
    expect(out.artifactPath).toBe("/a/d1");
    expect(out.logs).toContain("built");
  });
  it("FAILED on build failure, with logs, never throws", async () => {
    const out = await Effect.runPromise(runBuild(queued, failBuilder));
    expect(out.status).toBe("FAILED");
    expect(out.logs).toContain("oops");
  });
});
