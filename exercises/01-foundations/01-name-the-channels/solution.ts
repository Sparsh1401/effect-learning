import { Context, Data, Effect } from "effect";

export class Boom extends Data.TaggedError("Boom")<{ readonly why: string }> {}
export class Greeter extends Context.Tag("Greeter")<
  Greeter,
  { readonly greet: (name: string) => string }
>() {}

export const succeedFortyTwo: Effect.Effect<number, never, never> =
  Effect.succeed(42);

export const failWithBoom: Effect.Effect<never, Boom, never> = Effect.fail(
  new Boom({ why: "kaboom" }),
);

export const greetFromContext: Effect.Effect<string, never, Greeter> =
  Effect.gen(function* () {
    const greeter = yield* Greeter;
    return greeter.greet("Effect");
  });
