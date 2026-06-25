import { Context, Effect, Layer } from "effect";

export class Config extends Context.Tag("Config")<
  Config,
  { readonly greeting: string }
>() {}
export class Greeter extends Context.Tag("Greeter")<
  Greeter,
  { readonly greet: (name: string) => Effect.Effect<string> }
>() {}

export const ConfigLive = Layer.succeed(Config, { greeting: "Hello" });

export const GreeterLive: Layer.Layer<Greeter> = Layer.effect(
  Greeter,
  Effect.gen(function* () {
    const cfg = yield* Config;
    return Greeter.of({
      greet: (name) => Effect.succeed(`${cfg.greeting}, ${name}`),
    });
  }),
).pipe(Layer.provide(ConfigLive));
