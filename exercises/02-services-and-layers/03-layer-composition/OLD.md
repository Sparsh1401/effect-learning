# OLD.md — Dependency graph wiring before `Layer.provide`

Read this before `exercise.ts`. This exercise teaches how Effect wires services that depend on other
services.

## 1. The problem

A `Greeter` service needs `Config`. Consumers should only depend on `Greeter`; they should not have
to know how `Greeter` gets its config.

## 2. Default TypeScript solution

Plain TypeScript wires objects manually:

```ts
class Config {
  readonly greeting = "Hello";
}

class Greeter {
  constructor(private config: Config) {}

  greet(name: string) {
    return `${this.config.greeting}, ${name}`;
  }
}

const config = new Config();
const greeter = new Greeter(config);

console.log(greeter.greet("Ada"));
```

Expected output:

```text
Hello, Ada
```

## 3. What breaks

Manual wiring is order-sensitive and duplicated. Every app, test, script, and worker must remember
how to build `Config`, then `Greeter`.

With a large graph, missing or stale wiring becomes its own bug surface.

## 4. Thunk solution by hand

Before Effect, think of each layer as a recipe that consumes requirements and produces a service:

```ts
type Layer<Out, In = never> = (input: In) => Out;

type Config = { readonly greeting: string };
type Greeter = { readonly greet: (name: string) => string };

const ConfigLive: Layer<Config, void> = () => ({ greeting: "Hello" });

const GreeterLive: Layer<Greeter, Config> =
  (config) => ({ greet: (name) => `${config.greeting}, ${name}` });

const wiredGreeter = GreeterLive(ConfigLive(undefined));
console.log(wiredGreeter.greet("Ada"));
```

The wiring step feeds one layer's output into another layer's input.

## 5. How this maps to Effect

Effect layers do this with typed requirements:

```ts
const ConfigLive = Layer.succeed(Config, { greeting: "Hello" });

const GreeterBase = Layer.effect(
  Greeter,
  Effect.gen(function* () {
    const config = yield* Config;
    return Greeter.of({
      greet: (name) => Effect.succeed(`${config.greeting}, ${name}`),
    });
  }),
);

export const GreeterLive = GreeterBase.pipe(Layer.provide(ConfigLive));
```

Mapping:

| Hand-written layer | Real Effect |
| --- | --- |
| `(config) => greeter` | `Layer.effect(Greeter, ...)` requiring `Config` |
| `ConfigLive()` | `Layer.succeed(Config, ...)` |
| `GreeterLive(ConfigLive())` | `GreeterBase.pipe(Layer.provide(ConfigLive))` |
| fully wired greeter | `Layer.Layer<Greeter>` with no remaining `Config` |

## 6. Runnable mini-example

A program that needs only `Greeter` can now be provided with `GreeterLive`; it does not mention
`Config` at the call site.

## 7. Trade-off

For two objects wired once, manual construction is clearer.

Use `Layer` when the graph grows, is reused across entrypoints, or needs different implementations
for tests and production.

## 8. Now do the exercise

Open `exercise.ts`. Build `GreeterLive` from `Config`, then provide `ConfigLive` so the final layer
only outputs `Greeter`.
