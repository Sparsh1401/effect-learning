import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { signArtifactUrl, verifyArtifactUrl } from "./exercise";

describe("L5.05 signed-url", () => {
  it("verifies before expiry", async () => {
    const url = signArtifactUrl("org_a/dep_1.tgz", 60_000, 1_000, "secret");
    expect(
      await Effect.runPromise(verifyArtifactUrl(url, 30_000, "secret")),
    ).toBe("org_a/dep_1.tgz");
  });

  it("fails after expiry", async () => {
    const url = signArtifactUrl("org_a/dep_1.tgz", 60_000, 1_000, "secret");
    const exit = await Effect.runPromiseExit(
      verifyArtifactUrl(url, 70_001, "secret"),
    );
    expect(Exit.isFailure(exit)).toBe(true);
  });
});
