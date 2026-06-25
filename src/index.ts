// import {Effect} from 'effect'

import { effect } from "effect/Layer";

// THUNK A FUNCTION WITH NO ARGUMENT

type Effect<A> = () => A;

const randomNumberEffect = () => Math.random();

const run = <A>(effect: Effect<A>) => console.log(effect());

const repeat =
  <A>(effect: Effect<A>, counter: number): Effect<A[]> =>
  () => {
    const result: A[] = [];
    for (let i = 0; i < counter; i++) {
      result.push(effect());
    }
    return result;
  };

// run(repeat(repeat(randomNumberEffect, 3), 3));

const failingEffect: Effect<number> = () => {
  const x = Math.random();

  if (x <= 0.7) {
    console.log(`OOPS : ${x}`);
    throw new Error("KABOOOM!");
  } else {
    return x;
  }
};

const retryEffect =
  <A>(effect: Effect<A>, maxAttempts: number): Effect<A> =>
  () => {
    let remainingAttempts = maxAttempts;
    while (true) {
      try {
        return effect();
      } catch (err) {
        remainingAttempts -= 1;
        if (remainingAttempts === 0) {
          throw err;
        }
      }
    }
  };

const log =
  (message: string): Effect<void> =>
  () => {
    console.log(message);
  };

const andThen =
  <A, B>(effect: Effect<A>, f: (value: A) => Effect<B>): Effect<B> =>
  () => {
    const a = effect();
    const effectB = f(a);
    return effectB();
  };

run(retryEffect(failingEffect, 5));
