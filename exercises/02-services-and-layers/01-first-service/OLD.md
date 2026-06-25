# OLD.md — Service requirements before `Context.Tag`

Read this before `exercise.ts`. This exercise teaches the `R` channel: what a program needs before
it can run.

## 1. The problem

Business logic needs an id generator. In production it might generate random ids. In tests it should
return deterministic ids.

The dependency must be visible and swappable.

## 2. Default TypeScript solution

Plain TypeScript often reaches for a module singleton:

```ts
const idGen = {
  next: () => crypto.randomUUID(),
};

function newDeploymentId(): string {
  return "dep_" + idGen.next();
}
```

The function is easy to call, but the dependency is hidden.

## 3. What breaks

The signature is:

```ts
() => string
```

It does not say "I need an id generator." Tests have to monkey-patch the module singleton or refactor
the function to accept parameters.

The larger the call graph gets, the harder it is to see which functions secretly need which services.

## 4. Thunk solution by hand

Before Effect, make the requirement explicit with an environment argument:

```ts
type OldEffect<A, R> = (env: R) => A;

interface IdGen {
  readonly next: () => string;
}

const newDeploymentIdOld: OldEffect<string, IdGen> =
  (idGen) => "dep_" + idGen.next();

console.log(newDeploymentIdOld({ next: () => "test-1" }));
```

Expected output:

```text
dep_test-1
```

This is dependency injection as a thunk: "give me `R`, then I can produce `A`."

## 5. How this maps to Effect

Effect puts that environment argument in the `R` channel:

```ts
export class IdGen extends Context.Tag("IdGen")<
  IdGen,
  { readonly next: Effect.Effect<string> }
>() {}

export const newDeploymentId: Effect.Effect<string, never, IdGen> =
  Effect.gen(function* () {
    const gen = yield* IdGen;
    const id = yield* gen.next;
    return "dep_" + id;
  });
```

Mapping:

| Hand-written thunk | Real Effect |
| --- | --- |
| `(env: IdGen) => string` | `Effect.Effect<string, never, IdGen>` |
| function parameter `idGen` | `yield* IdGen` |
| pass fake object in test | `Effect.provideService` / `Layer` |
| missing env is a call error | missing `R` is a type error |

## 6. Runnable mini-example

```ts
Effect.runPromise(
  newDeploymentId.pipe(
    Effect.provideService(IdGen, { next: Effect.succeed("test-1") }),
  ),
);
```

This should produce `"dep_test-1"`.

## 7. Trade-off

Passing a dependency as a normal function parameter is fine for tiny code.

Use `Context.Tag` when dependencies are shared across many effects, need layers, or should be visible
in the Effect type instead of threaded manually through every function.

## 8. Now do the exercise

Open `exercise.ts`. Define `IdGen` and implement `newDeploymentId` by reading it from context.
