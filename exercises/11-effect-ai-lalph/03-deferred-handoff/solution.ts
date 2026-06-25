import { Deferred, Effect } from "effect";

export interface ChooseTaskTool {
  readonly chooseTask: (taskId: string) => Effect.Effect<void>;
}

export const makeChooseTaskTool = (
  chosen: Deferred.Deferred<string>,
): ChooseTaskTool => ({
  chooseTask: (taskId) => Deferred.succeed(chosen, taskId).pipe(Effect.asVoid),
});

export const orchestrate = (
  agent: (tool: ChooseTaskTool) => Effect.Effect<void>,
): Effect.Effect<string> =>
  Effect.gen(function* () {
    const chosen = yield* Deferred.make<string>();
    const tool = makeChooseTaskTool(chosen);
    yield* Effect.fork(agent(tool));
    return yield* Deferred.await(chosen);
  });
