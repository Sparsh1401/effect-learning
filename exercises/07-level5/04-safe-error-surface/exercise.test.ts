import { describe, expect, it } from "vitest";
import { toPublicError } from "./exercise";

describe("L5.04 safe-error-surface", () => {
  it("does not leak internal defect details", () => {
    const body = toPublicError(
      "trace_123",
      new Error("password=secret db exploded"),
    );
    const json = JSON.stringify(body);
    expect(body).toMatchObject({ error: "internal", traceId: "trace_123" });
    expect(json).not.toContain("password");
    expect(json).not.toContain("db exploded");
  });
});
