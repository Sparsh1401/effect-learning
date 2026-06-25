# 09 · Distributed Effect — Actors, Clusters & GenServer State Machines

> **Prerequisites:** modules 02 (services/layers), 06 (fibers/concurrency).
> **Objective:** understand stateful, addressable, distributed processes in Effect: the actor
> model, `@effect/cluster`, and GenServer-style state machines. Learnings + pseudocode.
> **Videos:** _Actor Model | Effect.ts Cluster_ (`Pp9ufBrtNgE`),
> _State machine & effect-genserver_ (`yaORuWtMLq4`).

Our Vlieger worker (Level 3) was one loop pulling from a queue. Real platforms run **many**
stateful workers across machines, each owning some state, addressable by id, surviving restarts.
That's the actor model — and Effect has first-class support for it.

## 1. The actor model in one paragraph

An **actor** is a process that owns private state and processes one message at a time from a
mailbox. You never touch its state directly — you send it a message and it decides what to do.
Because it handles messages sequentially, there are no data races _by construction_. This is the
opposite of sharing a `Ref` across fibers: instead of locking shared state, you give each unit of
state its own single-threaded owner.

You can already build a minimal actor with what you know (pseudocode):

```text
makeActor(initialState, handle):
  mailbox <- Queue.unbounded()                  # the inbox
  state   <- Ref(initialState)
  fork(forever {                                # one fiber = one actor, processes serially
    msg <- Queue.take(mailbox)
    s   <- Ref.get(state)
    s'  <- handle(s, msg)                        # your transition function
    Ref.set(state, s')
  })
  return { send: (msg) => Queue.offer(mailbox, msg) }
```

**Learning:** an actor = a `Queue` (mailbox) + a `Ref` (state) + one `Fiber` draining the queue.
Serial processing gives you race-freedom for free.

## 2. GenServer-style state machines (`effect-genserver`)

Elixir's GenServer formalizes the actor: `handle_call` (request→reply) and `handle_cast`
(fire-and-forget), over a typed state. The `effect-genserver` pattern brings this to Effect:
a typed state, typed messages, and a transition that returns the next state (and optionally a
reply). Pseudocode for a deployment actor:

```text
DeploymentActor:
  State = { status, logs }
  Msg   = StartBuild | AppendLog(line) | Finish(result) | GetStatus(reply)

  handle(state, msg):
    StartBuild        -> requires status == QUEUED  -> { ...state, status: BUILDING }
    AppendLog(line)   -> { ...state, logs: [...logs, line] }
    Finish(Ok)        -> { ...state, status: READY }
    Finish(Err)       -> { ...state, status: FAILED }
    GetStatus(reply)  -> reply(state.status); state          # call: replies, state unchanged
```

**Learning:** this is your Level-1 `transition` state machine, but now _owned by a living
process_ you message instead of a function you call. The same illegal-transition rules apply —
`handle` returns a typed failure on an illegal message. State machines + actors are the same idea
viewed from two angles: the machine is the _rules_, the actor is the _runtime_ that enforces them
one message at a time.

## 3. `@effect/cluster` — actors that scale across machines

`@effect/cluster` turns actors into **entities**: addressable by a type + id (e.g.
`Deployment("dep_123")`), automatically sharded across a pool of runner nodes, and **durable**
(state persisted, so an entity survives a node crash and is rehydrated elsewhere). Core ideas:

- **Entity** — a typed, addressable stateful process; you define its messages (often as an
  `@effect/rpc`-style schema group) and a behavior `Effect`.
- **Sharding** — the cluster maps each entity id to a runner; sending `Deployment("dep_123") <-
msg` routes to wherever that entity currently lives. You address by id, not by machine.
- **Singletons** — exactly-one processes (e.g. a scheduler) the cluster keeps alive somewhere.
- **Durable workflows** — `@effect/workflow` runs on top for replayable, crash-safe multi-step
  processes (perfect for "deploy" as a long workflow).

Pseudocode of the shape (illustrative):

```text
DeploymentEntity = Entity("Deployment", messages = DeploymentRpcs)
behavior = (entityId) => Effect.gen(function* () {
  state <- restoreOrInit(entityId)              # cluster persists state
  return handlers for each message, updating persisted state
})
# Anywhere in the cluster:
client = sharding.makeClient(DeploymentEntity)
yield* client(deploymentId).StartBuild({...})   # routed to the right node automatically
```

**Learning:** the jump from Level 3's single worker to a cluster is _conceptual continuity_, not a
rewrite. A durable entity is "the actor + the durable store + idempotency" you already built,
packaged and sharded. Everything you learned about typed messages (RPC, module 08), persisted
state (module 05), and structured concurrency (module 06) is what `@effect/cluster` automates.

## 4. When to reach for this (and when not)

- A single-process bounded worker pool (Level 4) is enough for a long time. Don't add a cluster
  before you need horizontal scale or per-entity durability.
- Reach for entities when you need **per-id ordering + state** at scale (one deployment, one
  user session, one chat) without hand-rolling sharding and failover.
- A GenServer/actor in-process is the right tool when you need serial access to one piece of
  mutable state without lock juggling — even on a single node.

## 5. Exercises (learnings — specs)

1. **Build a mini-actor.** Implement `makeActor(initial, handle)` from §1 (`Queue`+`Ref`+`Fiber`);
   send 100 increment messages from concurrent fibers, assert the final count is exactly 100
   (serial processing = no races).
2. **Deployment GenServer.** Model the §2 state machine as an actor; assert an illegal message
   (e.g. `Finish` before `StartBuild`) yields a typed failure / no-op, and `GetStatus` replies.
3. **Graceful stop.** Give the actor a `Stop` message that drains the mailbox and runs a finalizer;
   prove cleanup via a `Scope` (no leaked fiber).
4. **(Stretch, reading)** Sketch how you'd model `Deployment` as an `@effect/cluster` entity:
   what's the id, the message schema, the persisted state, and which transitions must be idempotent.

## 6. Completion criteria

- [ ] You can build an actor from `Queue` + `Ref` + `Fiber` and explain why it's race-free.
- [ ] You can express a state machine as a GenServer-style `handle(state, msg)`.
- [ ] You can explain what an `@effect/cluster` Entity adds (addressing, sharding, durability) and
      when it's worth it over a single worker pool.
