import { Data, Effect, Ref } from "effect";

export class ActorStopped extends Data.TaggedError("ActorStopped")<{}> {}
export type Log = Ref.Ref<ReadonlyArray<string>>;

export interface StoppableActor {
  readonly send: (message: string) => Effect.Effect<string, ActorStopped>;
  readonly stop: Effect.Effect<void>;
}

export const makeStoppableActor = (_log: Log): Effect.Effect<StoppableActor> =>
  Effect.gen(function* () {
    const stopped = yield* Ref.make(false);
    return {
      send: (message) => Effect.succeed(`handled:${message}`),
      // TODO: set stopped and run cleanup.
      stop: Ref.set(stopped, true),
    };
  });
