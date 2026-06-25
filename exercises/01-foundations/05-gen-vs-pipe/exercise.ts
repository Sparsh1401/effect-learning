import { Effect } from "effect";

export const getUser = (
  id: string,
): Effect.Effect<{ id: string; name: string }> =>
  Effect.succeed({ id, name: `user-${id}` });
export const getOrders = (
  userId: string,
): Effect.Effect<ReadonlyArray<{ total: number }>> =>
  Effect.succeed([{ total: 10 }, { total: 20 }].map((o) => ({ ...o })));

export interface Summary {
  readonly name: string;
  readonly orderCount: number;
}

// TODO: implement with Effect.gen.
export const summaryGen = (id: string): Effect.Effect<Summary> =>
  Effect.gen(function* () {
    const user = yield* getUser(id);
    const orders = yield* getOrders(user.id);
    return { name: user.name, orderCount: orders.length };
  }); // <- fix me

// TODO: implement with .pipe (no gen).
export const summaryPipe = (id: string): Effect.Effect<Summary> =>
  getUser(id).pipe(
    Effect.flatMap((user) =>
      getOrders(user.id).pipe(
        Effect.map((orders) => ({
          name: user.name,
          orderCount: orders.length,
        })),
      ),
    ),
  );
