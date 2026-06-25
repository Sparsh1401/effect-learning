import { Effect } from "effect";

// TODO: run each item with bounded concurrency of 5, preserving order.
export const runAll = <A, B, E>(
  dataset: ReadonlyArray<A>,
  runCase: (a: A) => Effect.Effect<B, E>,
): Effect.Effect<ReadonlyArray<B>, E> =>
  Effect.forEach(dataset, runCase, { concurrency: 1 }); // <- fix me (cap should be 5)
