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
  _agent: (tool: ChooseTaskTool) => Effect.Effect<void>,
): Effect.Effect<string> =>
  // TODO: fork the agent and await the Deferred it completes.
  Effect.succeed("none");
