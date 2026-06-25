import { Data, Effect, Random } from "effect";

class SumVeryBig extends Data.TaggedError("SumVeryBig") {}

const calculateSum: Effect.Effect<number, SumVeryBig> = Effect.gen(
  function* () {
    const sum: number = add(yield* Random.nextIntBetween(1, 5), 1);
    yield* Effect.sleep("1 second");
    if (sum >= 7) yield* Effect.fail(new SumVeryBig());
    return sum;
  },
);

function add(a: number, b: number) {
  let sum = 0;
  for (let i = a; i < b; i++) {
    sum += i;
  }
  return sum;
}

Effect.runPromise(calculateSum)
  .then((sum) => console.log("Result:", sum))
  .catch((err) => console.log("Error:", err));
