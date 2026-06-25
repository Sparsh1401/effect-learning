import { Effect, Ref } from "effect";

export interface InfraState {
  readonly active: ReadonlySet<string>;
  readonly destroyed: ReadonlyArray<string>;
}

export const makeState = (
  active: ReadonlyArray<string>,
): Effect.Effect<Ref.Ref<InfraState>> =>
  Ref.make<InfraState>({ active: new Set(active), destroyed: [] });

export const reconcile = (
  state: Ref.Ref<InfraState>,
  declared: ReadonlyArray<string>,
): Effect.Effect<void> =>
  Ref.update(state, (current) => {
    // TODO: record resources that were active but are no longer declared.
    return { ...current, active: new Set([...current.active, ...declared]) };
  });
