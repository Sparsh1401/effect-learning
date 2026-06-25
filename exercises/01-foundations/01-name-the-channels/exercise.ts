import { Context, Data, Effect } from "effect";

export class Boom extends Data.TaggedError("Boom")<{ readonly why: string }> {}

export class Greeter extends Context.Tag("Greeter")<
  Greeter,
  { readonly greet: (name: string) => string }
>() {}

// TODO 1: succeed with the number 42.
export const succeedFortyTwo: Effect.Effect<number, never, never> =
  Effect.succeed(42); // <- fix me

// TODO 2: always fail with new Boom({ why: "kaboom" }).
export const failWithBoom: Effect.Effect<never, Boom, never> = Effect.fail(
  new Boom({ why: "kaboom" }),
); // <- fix me

// TODO 3: read the Greeter service and return greet("Effect").
export const greetFromContext: Effect.Effect<string, never, Greeter> =
  Effect.gen(function* () {
    const greeter = yield* Greeter;
    return greeter.greet("Effect"); // <- fix me
  });

if (process.argv[1]?.endsWith("exercise.ts")) {
  Effect.runPromise(
    greetFromContext.pipe(
      Effect.provideService(Greeter, { greet: (n) => `Hello, ${n}!` }),
    ),
  ).then(console.log);
}
