import { Effect, Ref } from "effect";

export interface RunStats {
  readonly total: number;
  readonly passed: number;
  readonly sumScore: number;
}

export const aggregate = (
  scores: ReadonlyArray<number>,
  threshold: number,
): Effect.Effect<RunStats> =>
  Effect.gen(function* () {
    const stats = yield* Ref.make<RunStats>({
      total: 0,
      passed: 0,
      sumScore: 0,
    });
    yield* Effect.forEach(scores, (value) =>
      Ref.update(stats, (s) => ({
        total: s.total + 1,
        passed: s.passed + (value >= threshold ? 1 : 0),
        sumScore: s.sumScore + value,
      })),
    );
    return yield* Ref.get(stats);
  });
