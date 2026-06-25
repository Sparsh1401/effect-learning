import { Data, Effect, Ref } from "effect";

export class ActorStopped extends Data.TaggedError("ActorStopped")<{}> {}
export type Log = Ref.Ref<ReadonlyArray<string>>;

export interface StoppableActor {
  readonly send: (message: string) => Effect.Effect<string, ActorStopped>;
  readonly stop: Effect.Effect<void>;
}

export const makeStoppableActor = (log: Log): Effect.Effect<StoppableActor> =>
  Effect.gen(function* () {
    const stopped = yield* Ref.make(false);
    return {
      send: (message) =>
        Ref.get(stopped).pipe(
          Effect.flatMap((isStopped) =>
            isStopped
              ? Effect.fail(new ActorStopped())
              : Effect.succeed(`handled:${message}`),
          ),
        ),
      stop: Ref.modify(stopped, (isStopped) => {
        if (isStopped) return [Effect.void, true] as const;
        return [Ref.update(log, (lines) => [...lines, "close"]), true] as const;
      }).pipe(Effect.flatten),
    };
  });
