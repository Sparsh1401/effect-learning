import { Effect, Ref } from "effect";

export interface BuildStats {
  readonly current: number;
  readonly max: number;
}

export interface BuildRunner {
  readonly run: (id: string) => Effect.Effect<void>;
  readonly stats: Ref.Ref<BuildStats>;
}

export const makeBuildRunner = (
  maxConcurrent: number,
): Effect.Effect<BuildRunner> =>
  Effect.gen(function* () {
    const semaphore = yield* Effect.makeSemaphore(maxConcurrent);
    const stats = yield* Ref.make<BuildStats>({ current: 0, max: 0 });

    const run = (_id: string): Effect.Effect<void> =>
      semaphore.withPermits(1)(
        Ref.update(stats, (s) => {
          const current = s.current + 1;
          return { current, max: Math.max(s.max, current) };
        }).pipe(
          Effect.zipRight(Effect.sleep("1 millis")),
          Effect.ensuring(
            Ref.update(stats, (s) => ({ ...s, current: s.current - 1 })),
          ),
        ),
      );

    return { run, stats };
  });
