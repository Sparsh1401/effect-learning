# A·01 · Agent loop

🎯 Run a tiny agent loop: model chooses a tool, tool returns an observation, model finalizes.

🛠️ **Do:** keep looping until the model returns a `final` decision.

💯 **Stretch:** append tool observations to the message history before the next model call.

## Hints

1. A model returns either `{ type: "tool" }` or `{ type: "final" }`.
2. A registry maps tool names to handlers.
3. On a tool decision, run the handler and append an observation message.
4. Use a small recursive helper for the loop.

## 🏁 Gate

- [ ] Fake model calls one tool, then finalizes from the observation.
