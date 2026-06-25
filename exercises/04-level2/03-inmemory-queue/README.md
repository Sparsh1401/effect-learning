# L2·03 · An in-memory queue port

**Type:** implementation · **Time:** 25 min

Implement a `DeploymentQueue` port backed by Effect's `Queue`. FIFO; `offer` enqueues an id,
`take` blocks until one is available.

- `DeploymentQueue` tag: `{ offer(id), take }`.
- `InMemoryDeploymentQueue` — `Layer.effect` allocating a `Queue.unbounded`.

## Hints

1. `Queue.unbounded<string>()` is itself an Effect; allocate it in `Layer.effect`.
2. `Queue.offer(q, id)`, `Queue.take(q)`.
3. `take` blocks; in the test, offer before taking.

## Completion criteria

- [ ] Offer 3 ids, take 3 -> FIFO order. Test green.
