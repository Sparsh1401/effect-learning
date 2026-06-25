# OLD.md — Graceful stop before using Effect

Read this before `exercise.ts`. This exercise is about **graceful shutdown**: stop sets a flag,
runs cleanup once, and `send` fails with `ActorStopped` afterward.

## 1. The problem

An actor handles messages until stopped. `stop` should append `"close"` to a log and reject future
`send` calls. Repeated stops must not double-clean.

The questions a maintainer must answer are:

- Is the actor stopped?
- Does cleanup run exactly once?
- What typed failure do callers get after stop?

Default TypeScript sets a flag but still handles messages.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
let stopped = false;
const log: string[] = [];

const actor = {
  send: (message: string) => `handled:${message}`,
  stop: () => {
    stopped = true;
    // BUG: no cleanup log, send ignores stopped
  },
};

actor.stop();
console.log(actor.send("hello"));
console.log(stopped, log);
```

Expected output:

```text
handled:hello
true []
```

Messages still succeed; cleanup never ran.

## 3. What breaks

The starter:

```ts
send: (message) => Effect.succeed(`handled:${message}`),
stop: Ref.set(stopped, true),
```

- **`send` ignores `stopped`:** no `ActorStopped` after shutdown.
- **No cleanup marker:** log never gets `"close"`.
- **Non-idempotent stop:** repeated stops may duplicate cleanup without `Ref.modify`.

Graceful stop is a lifecycle concern — same family as scoped finalizers.

## 4. Thunk solution by hand

Before Effect, check stopped before handle and guard cleanup:

```ts
class ActorStopped {
  readonly _tag = "ActorStopped";
}

type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

let stopped = false;
const log: string[] = [];

const sendOld = (message: string): Result<string, ActorStopped> => {
  if (stopped) {
    return { _tag: "Err", error: new ActorStopped() };
  }
  return { _tag: "Ok", value: `handled:${message}` };
};

const stopOld = (): void => {
  if (stopped) return;
  stopped = true;
  log.push("close");
};

stopOld();
console.log(sendOld("hello"));
console.log(log);
```

Expected output:

```text
{ _tag: 'Err', error: ActorStopped { _tag: 'ActorStopped' } }
[ 'close' ]
```

Stop is idempotent; send respects the flag.

## 5. How this maps to Effect

Effect stores stopped in `Ref` and uses typed failure in `send`:

| Hand-written stop | Real Effect |
| --- | --- |
| `if (stopped) fail` | read `Ref` in `send`, `Effect.fail(new ActorStopped())` |
| cleanup once | `Ref.modify` to flip flag and append `"close"` only first time |
| stop effect | `stop` sets stopped + cleanup |
| log param | `Log` ref passed to `makeStoppableActor` |

Your exercise:

```ts
export const makeStoppableActor = (log: Log): Effect.Effect<StoppableActor> =>
  Effect.gen(function* () {
    const stopped = yield* Ref.make(false);
    return {
      send: (message) => Effect.succeed(`handled:${message}`),
      // TODO: set stopped and run cleanup.
      stop: Ref.set(stopped, true),
    };
  });
```

Check `stopped` before handling. On `stop`, append `"close"` to `log` once (consider `Ref.modify`).

## 6. Trade-off

A boolean flag and `if` in one module is simple for a demo.

Modeling stop as typed failure keeps call sites honest and matches cluster actor shutdown semantics.

## 7. When plain TypeScript is enough

A short-lived worker that exits the process on SIGTERM does not need message-level rejection — the
process death is the guard.

## 8. Nearest contrast

Cleanup and lifecycle — [04-resource-cleanup](../../../course/contrasts/04-resource-cleanup.md).
Graceful shutdown theme in Level 5:
[07 · Level 5 — Vercel-Grade Reliability & Operations](../../../course/07-level5-vercel-grade.md)
§3. Chapter:
[09 · Distributed Effect — Actors, Clusters & GenServer](../../../course/09-distributed-cluster.md).

## 9. Now do the exercise

Open `exercise.ts`. Make `stop` set stopped, append `"close"` once to `log`, and make `send` fail
with `ActorStopped` after stop. Repeated stops should not double-clean.
