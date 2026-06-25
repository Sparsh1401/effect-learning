import { Data, Effect } from "effect";

export class ToolFailed extends Data.TaggedError("ToolFailed")<{
  readonly reason: string;
}> {}

export const makeCachedTool = (
  work: (key: string) => Effect.Effect<string, ToolFailed>,
  _successTtlMs: number,
  _failureTtlMs: number,
): Effect.Effect<{
  readonly call: (
    key: string,
    nowMs: number,
  ) => Effect.Effect<string, ToolFailed>;
}> =>
  Effect.succeed({
    call: (key: string, _nowMs: number): Effect.Effect<string, ToolFailed> =>
      // TODO: cache by key with different TTLs for success and failure.
      work(key),
  });
