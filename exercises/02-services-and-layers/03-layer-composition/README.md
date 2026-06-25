# 03 · Wiring one service that depends on another

**Type:** implementation · **Time:** 25 min

Real systems are graphs: a `Greeter` needs `Config`. You implement two layers and wire them
with `Layer.provide`, so consumers of `Greeter` never see `Config` in their `R`.

Read [`OLD.md`](./OLD.md) first. It shows manual constructor wiring, a hand-written layer function,
and how that maps to `Layer.effect`, `Layer.succeed`, and `Layer.provide`.

- `Config` (Context.Tag) shape `{ greeting: string }`.
- `Greeter` (Context.Tag) shape `{ greet: (name: string) => Effect<string> }`.
- `ConfigLive` — `Layer.succeed(Config, { greeting: "Hello" })`.
- `GreeterLive` — `Layer.effect(Greeter, ...)` that reads `Config` and uses its greeting.
  Then `.pipe(Layer.provide(ConfigLive))` so the wired layer's only output is `Greeter`.

## Staged hints

1. **Directional:** build `Greeter` _inside_ a `Layer.effect` that `yield*`s `Config`.
2. **API:** `Layer.succeed`, `Layer.effect`, `Layer.provide`.
3. **Partial:** `Layer.effect(Greeter, Effect.gen(function* () { const cfg = yield* Config; return Greeter.of({ greet: (n) => Effect.succeed(cfg.greeting + ', ' + n) }); }))`.
4. Wire: `GreeterLive = base.pipe(Layer.provide(ConfigLive))`.

## Completion criteria

- [ ] `GreeterLive` has output `Greeter` and **no** remaining `Config` requirement.
- [ ] Test green providing only `GreeterLive`.
