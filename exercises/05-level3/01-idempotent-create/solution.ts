import { Effect, HashMap, Option, Ref } from "effect";

export interface Deployment {
  readonly id: string;
  readonly key: string;
}

export interface IdempotentStore {
  readonly create: (key: string) => Effect.Effect<Deployment>;
}

interface State {
  readonly seq: number;
  readonly byKey: HashMap.HashMap<string, Deployment>;
}

export const makeStore: Effect.Effect<IdempotentStore> = Effect.gen(
  function* () {
    const state = yield* Ref.make<State>({ seq: 0, byKey: HashMap.empty() });

    // The whole check-and-insert happens inside one atomic Ref.modify, so even
    // concurrent retries with the same key collapse to a single row.
    const create = (key: string): Effect.Effect<Deployment> =>
      Ref.modify(state, (s) => {
        const existing = HashMap.get(s.byKey, key);
        if (Option.isSome(existing)) return [existing.value, s] as const;
        const seq = s.seq + 1;
        const dep: Deployment = { id: `dep_${seq}`, key };
        return [dep, { seq, byKey: HashMap.set(s.byKey, key, dep) }] as const;
      });

    return { create };
  },
);
