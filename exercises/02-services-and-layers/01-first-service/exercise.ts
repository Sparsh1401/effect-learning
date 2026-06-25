import { Context, Effect } from "effect";

// TODO: define the IdGen tag with shape { next: Effect.Effect<string> }.
export class IdGen extends Context.Tag("IdGen")<
  IdGen,
  { readonly next: Effect.Effect<string> }
>() {}

// TODO: read IdGen and return "dep_" + the generated id.
export const newDeploymentId: Effect.Effect<string, never, IdGen> =
  Effect.succeed("TODO"); // <- fix me
