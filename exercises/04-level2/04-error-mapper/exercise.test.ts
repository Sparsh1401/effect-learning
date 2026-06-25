import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import {
  DeploymentNotFound,
  InvalidTransition,
  ProjectNotFound,
  QuotaExceeded,
  toHttp,
} from "./exercise";

describe("L2.04 error-mapper", () => {
  it("success -> 200", async () => {
    expect(await Effect.runPromise(toHttp(Effect.succeed({ ok: 1 })))).toEqual({
      status: 200,
      body: { ok: 1 },
    });
  });
  it("maps each tag", async () => {
    const codes = await Promise.all([
      Effect.runPromise(
        toHttp(Effect.fail(new ProjectNotFound({ projectId: "p" }))),
      ),
      Effect.runPromise(
        toHttp(Effect.fail(new DeploymentNotFound({ id: "d" }))),
      ),
      Effect.runPromise(
        toHttp(
          Effect.fail(new InvalidTransition({ from: "READY", to: "BUILDING" })),
        ),
      ),
      Effect.runPromise(toHttp(Effect.fail(new QuotaExceeded({ limit: 5 })))),
    ]);
    expect(codes.map((r) => r.status)).toEqual([404, 404, 409, 429]);
  });
});
