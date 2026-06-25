import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { type Deployment, transition } from "./exercise";

const d = (status: Deployment["status"]): Deployment => ({ status, logs: [] });

describe("L1.02 state-machine", () => {
  it("allows legal edges and returns a new object", async () => {
    const input = d("QUEUED");
    const out = await Effect.runPromise(transition(input, "BUILDING"));
    expect(out.status).toBe("BUILDING");
    expect(input.status).toBe("QUEUED"); // unchanged
  });
  it("BUILDING -> READY and BUILDING -> FAILED legal", async () => {
    expect(
      (await Effect.runPromise(transition(d("BUILDING"), "READY"))).status,
    ).toBe("READY");
    expect(
      (await Effect.runPromise(transition(d("BUILDING"), "FAILED"))).status,
    ).toBe("FAILED");
  });
  it("rejects illegal edges", async () => {
    for (const [from, to] of [
      ["QUEUED", "READY"],
      ["READY", "BUILDING"],
      ["FAILED", "READY"],
    ] as const) {
      expect(
        Exit.isFailure(await Effect.runPromiseExit(transition(d(from), to))),
      ).toBe(true);
    }
  });
});
