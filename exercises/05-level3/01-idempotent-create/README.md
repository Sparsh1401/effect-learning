# L3·01 · Idempotent create

**Type:** implementation · **Time:** 25 min · **Bloom:** Apply

🎯 A retried `POST /deployments` with the same `Idempotency-Key` must return the _same_ deployment,
never create a second one.

🧠 Idempotency is a `key → result` map, written **atomically with** the create — look up the key and
insert in one step so a retry can't slip through.

🛠️ **Do:** implement `makeStore.create(key)` so the same key returns the same `Deployment`, and
different keys mint new ones.

🔬 **Debug:** the starter mints a fresh id on every call — `create("k1")` twice yields two ids. Find why.

💯 **Stretch:** make it safe under concurrency — two simultaneous `create("dup")` must still yield one
row. Do the check-and-insert inside a single `Ref.modify`, never get-then-set.

## Hints

1. Hold `{ seq, byKey }` in **one** `Ref` so lookup + insert are one atomic step.
2. `HashMap.get(map, key)` returns an `Option`; branch with `Option.isSome`.
3. `Ref.modify(ref, s => [result, newState] as const)` returns `result` as an Effect.
4. New id: bump `seq`, format `dep_${seq}`.

## 🏁 Gate

- [ ] Same key → same id; different key → new id (baseline test green).
- [ ] 💯 Concurrent same-key creates → exactly one id.
