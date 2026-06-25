# OLD.md — Test doubles before swapping layers

Read this before `exercise.ts`. This exercise teaches why services are ports and implementations are
layers.

## 1. The problem

You need to test `notifyDeploymentReady` without sending real email.

The business logic should say "send this message." The test should record what would have been sent.

## 2. Default TypeScript solution

Plain TypeScript often hard-wires a module singleton:

```ts
const emailer = {
  send: (to: string, body: string) => {
    throw new Error("would hit the real mail API: " + to);
  },
};

function notify(userId: string): string {
  emailer.send(userId, "welcome!");
  return "notified " + userId;
}

(emailer as any).send = (to: string) => console.log("[fake] pretended to email", to);
console.log(notify("u1"));
```

## 3. What breaks

The fake is global mutation. It stays installed for other tests in the same process.

It is order-dependent: one test can affect another.

It can drift from the real contract because the monkey patch is usually an untyped blob.

## 4. Thunk solution by hand

Before Effect, pass the dependency through an environment:

```ts
type OldEffect<A, R> = (env: R) => A;

interface Mailer {
  readonly send: (to: string, body: string) => void;
}

const notifyOld = (to: string, id: string): OldEffect<void, Mailer> =>
  (mailer) => mailer.send(to, `Deployment ${id} is READY`);

const outbox: Array<{ to: string; body: string }> = [];

notifyOld("a@example.com", "dep_1")({
  send: (to, body) => outbox.push({ to, body }),
});

console.log(outbox);
```

The fake is local to this call. No monkey patch.

## 5. How this maps to Effect

Effect puts the mailer in `R` and lets tests provide a fake layer:

```ts
export const notifyDeploymentReady = (
  to: string,
  id: string,
): Effect.Effect<void, never, Mailer> =>
  Effect.gen(function* () {
    const mailer = yield* Mailer;
    yield* mailer.send(to, `Deployment ${id} is READY`);
  });
```

The test layer can record into a `Ref`:

```ts
const TestMailerLive = Layer.effect(
  Mailer,
  Effect.gen(function* () {
    const sent = yield* SentBox;
    return Mailer.of({
      send: (to, body) => Ref.update(sent, (xs) => [...xs, { to, body }]),
    });
  }),
);
```

Mapping:

| Hand-written env | Real Effect |
| --- | --- |
| `(env: Mailer) => A` | `Effect.Effect<A, never, Mailer>` |
| local fake object | fake `Layer` |
| outbox array | `Ref` exposed through `SentBox` |
| call with fake env | `Effect.provide(TestMailerLive)` |

## 6. Runnable mini-example

After running with the fake layer, the outbox should contain:

```text
[{ to: '...', body: 'Deployment dep_1 is READY' }]
```

No real email is sent.

## 7. Trade-off

If a function already accepts its dependency as a direct parameter, passing a fake is enough.

Use layers when the dependency is deep in the Effect call graph and you want one local `provide` to
swap the implementation.

## 8. Now do the exercise

Open `exercise.ts`. Make `notifyDeploymentReady` use `Mailer`, and make `TestMailerLive` record into
`SentBox`.
