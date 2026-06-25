import { Effect } from "effect";

export const runAll = <A, B, E>(
  dataset: ReadonlyArray<A>,
  runCase: (a: A) => Effect.Effect<B, E>,
): Effect.Effect<ReadonlyArray<B>, E> =>
  Effect.forEach(dataset, runCase, { concurrency: 5 });
