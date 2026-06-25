import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { makeStore } from "./exercise";

describe("L3.01 idempotent-create", () => {
  it("same key -> same deployment; different key -> new", async () => {
    const program = Effect.gen(function* () {
      const store = yield* makeStore;
      const a1 = yield* store.create("k1");
      const a2 = yield* store.create("k1");
      const b = yield* store.create("k2");
      return { a1, a2, b };
    });
    const { a1, a2, b } = await Effect.runPromise(program);
    expect(a2.id).toBe(a1.id); // idempotent retry
    expect(b.id).not.toBe(a1.id); // new key -> new id
  });

  it("💯 concurrent same-key creates yield exactly one id", async () => {
    const program = Effect.gen(function* () {
      const store = yield* makeStore;
      const results = yield* Effect.all(
        [store.create("dup"), store.create("dup"), store.create("dup")],
        { concurrency: "unbounded" },
      );
      return new Set(results.map((r) => r.id)).size;
    });
    expect(await Effect.runPromise(program)).toBe(1);
  });
});
