import { Effect, HashMap, Ref } from "effect";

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

    const create = (key: string): Effect.Effect<Deployment> =>
      Ref.modify(state, (s) => {
        // TODO: if `key` already produced a deployment, return that SAME one.
        // Right now we always mint a new id — fix this so retries are idempotent.
        const seq = s.seq + 1;
        const dep: Deployment = { id: `dep_${seq}`, key };
        return [dep, { seq, byKey: HashMap.set(s.byKey, key, dep) }] as const;
      });

    return { create };
  },
);
