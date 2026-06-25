import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { describeBindings, makeAppLayer } from "./exercise";

describe("IaC.03 bindings-to-layers", () => {
  it("provides all infra bindings through layers", async () => {
    const layer = makeAppLayer({
      dbUrl: "db://main",
      queueUrl: "queue://builds",
      bucketUrl: "bucket://artifacts",
    });

    expect(
      await Effect.runPromise(describeBindings.pipe(Effect.provide(layer))),
    ).toBe("db://main|queue://builds|bucket://artifacts");
  });
});
