# A·03 · Step limit

🎯 Agent loops need a hard step budget so a bad model cannot run forever.

🛠️ **Do:** decrement a remaining-step counter on every model decision and fail with `StepLimitReached` at zero.

💯 **Stretch:** test a model that never finalizes.

## Hints

1. The budget counts model decisions, not only tool calls.
2. Recurse with `remaining - 1`.
3. A non-final decision can be represented as `continue` in this exercise.
4. Fail before asking the model when the budget is exhausted.

## 🏁 Gate

- [ ] A model that never finalizes fails at the configured limit.
