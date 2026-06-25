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

// TODO: build GreeterLive reading Config, then provide ConfigLive so its only output is Greeter.
export const GreeterLive: Layer.Layer<Greeter> = Layer.succeed(Greeter, {
  greet: () => Effect.succeed("TODO"),
}); // <- fix me
