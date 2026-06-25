import { Data, Effect, Queue, Stream } from "effect";

export interface Issue {
  readonly id: string;
  readonly title: string;
}

export class IssueFetchError extends Data.TaggedError("IssueFetchError")<{}> {}

export interface IssueAdapter {
  readonly issues: Effect.Effect<ReadonlyArray<Issue>, IssueFetchError>;
}

export interface IssuePort {
  readonly refresh: Effect.Effect<void, IssueFetchError>;
  readonly changes: Stream.Stream<ReadonlyArray<Issue>>;
}

export const makeIssuePort = (
  adapter: IssueAdapter,
): Effect.Effect<IssuePort> =>
  Effect.gen(function* () {
    const queue = yield* Queue.unbounded<ReadonlyArray<Issue>>();
    return {
      // BUG: a failed fetch fails refresh instead of keeping the feed alive.
      refresh: adapter.issues.pipe(
        Effect.flatMap((issues) => Queue.offer(queue, issues)),
        Effect.asVoid,
      ),
      changes: Stream.fromQueue(queue),
    };
  });
