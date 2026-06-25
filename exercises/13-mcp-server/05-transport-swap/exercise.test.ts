import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { makeServer, type Toolkit } from "./exercise";

describe("MCP.05 transport-swap", () => {
  it("keeps toolkit semantics unchanged across transports", async () => {
    const toolkit: Toolkit = {
      search: (query) => Effect.succeed(`result:${query}`),
    };
    const stdio = makeServer(toolkit, "stdio");
    const http = makeServer(toolkit, "http");

    expect(await Effect.runPromise(stdio.call("search", "Effect"))).toBe(
      "result:Effect",
    );
    expect(await Effect.runPromise(http.call("search", "Effect"))).toBe(
      "result:Effect",
    );
  });
});
