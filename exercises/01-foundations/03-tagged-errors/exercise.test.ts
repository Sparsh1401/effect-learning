import { describe, expect, it } from "vitest";
import { Cause, Effect, Exit } from "effect";
import { createDeployment, type World } from "./exercise";

const world: World = {
  projects: new Set(["p1"]),
  quota: 2,
  counts: { p1: 1 },
  names: new Set(["dup"]),
};
const tagOf = async (eff: Effect.Effect<unknown, { _tag: string }>) => {
  const exit = await Effect.runPromiseExit(eff);
  if (Exit.isSuccess(exit)) return "OK";
  const f = Cause.failureOption(exit.cause);
  return (f as any)?.value?._tag ?? "DEFECT";
};

describe("03 tagged-errors", () => {
  it("succeeds for a valid create", async () => {
    expect(
      await tagOf(createDeployment({ projectId: "p1", name: "fresh" }, world)),
    ).toBe("OK");
  });
  it("ProjectNotFound", async () => {
    expect(
      await tagOf(createDeployment({ projectId: "nope", name: "x" }, world)),
    ).toBe("ProjectNotFound");
  });
  it("QuotaExceeded", async () => {
    expect(
      await tagOf(
        createDeployment(
          { projectId: "p1", name: "x" },
          { ...world, counts: { p1: 2 } },
        ),
      ),
    ).toBe("QuotaExceeded");
  });
  it("NameTaken", async () => {
    expect(
      await tagOf(createDeployment({ projectId: "p1", name: "dup" }, world)),
    ).toBe("NameTaken");
  });
});
