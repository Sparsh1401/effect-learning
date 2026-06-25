import { Data, Effect, Ref } from "effect";

export class PaymentGatewayTimeout extends Data.TaggedError(
  "PaymentGatewayTimeout",
)<{}> { }
export class CardDeclined extends Data.TaggedError("CardDeclined")<{
  readonly code: string;
}> { }

export type Scenario = "ok" | "declined" | "flaky";

export interface Charger {
  readonly charge: (
    s: Scenario,
  ) => Effect.Effect<string, PaymentGatewayTimeout | CardDeclined>;
  readonly calls: Ref.Ref<number>;
}

export const makeCharger = (): Effect.Effect<Charger> =>
  Effect.gen(function* () {
    const calls = yield* Ref.make(0);
    const charge = (s: Scenario) =>
      Ref.updateAndGet(calls, (n) => n + 1).pipe(
        Effect.flatMap(
          (n): Effect.Effect<string, PaymentGatewayTimeout | CardDeclined> => {
            if (s === "ok") return Effect.succeed("charged");
            if (s === "declined")
              return Effect.fail(new CardDeclined({ code: "51" }));
            // flaky: fails twice, then succeeds
            return n >= 3
              ? Effect.succeed("charged")
              : Effect.fail(new PaymentGatewayTimeout());
          },
        ),
      );
    return { charge, calls };
  });

// BUG: this retries EVERY failure, including CardDeclined. Fix the policy.
export const safeCharge = (
  charger: Charger,
  scenario: Scenario,
): Effect.Effect<string, PaymentGatewayTimeout | CardDeclined> =>
  Effect.retry(charger.charge(scenario), {
    times: 4,
    while: (error) => error._tag === "PaymentGatewayTimeout",
  });
