import { Context, Effect } from "effect";

export class IdGen extends Context.Tag("IdGen")<
  IdGen,
  { readonly next: Effect.Effect<string> }
>() {}

export const newDeploymentId: Effect.Effect<string, never, IdGen> = Effect.gen(
  function* () {
    const gen = yield* IdGen;
    const id = yield* gen.next;
    return `dep_${id}`;
  },
);
