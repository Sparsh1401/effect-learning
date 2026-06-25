import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { makeStore } from "./exercise";

describe("06 ref-counter", () => {
  it("set/get/update/size round-trip", async () => {
    const program = Effect.gen(function* () {
      const store = yield* makeStore<number>();
      yield* store.set("a", 1);
      yield* store.set("b", 10);
      yield* store.update("b", (n) => n + 5);
      const a = yield* store.get("a");
      const b = yield* store.get("b");
      const size = yield* store.size;
      return { a, b, size };
    });
    expect(await Effect.runPromise(program)).toEqual({ a: 1, b: 15, size: 2 });
  });
  it("get fails NotFound when missing", async () => {
    const program = Effect.gen(function* () {
      const store = yield* makeStore<number>();
      return yield* store.get("missing");
    });
    expect(Exit.isFailure(await Effect.runPromiseExit(program))).toBe(true);
  });
});
