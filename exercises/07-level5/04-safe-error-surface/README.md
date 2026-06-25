# L5·04 · Safe error surface

🎯 A defect should produce a safe public body with a trace id, without leaking stack traces or messages.

🛠️ **Do:** ignore the internal cause in the public mapper and return `{ error: "internal", traceId }`.

💯 **Stretch:** keep the cause available to internal logging outside this public body.

## Hints

1. The public response is for users, not operators.
2. The trace id is the join key to logs/traces.
3. Do not serialize `Error.message`, `stack`, SQL, paths, or secrets.
4. Test with a scary internal error string.

## 🏁 Gate

- [ ] Public JSON contains `internal` and the trace id.
- [ ] Public JSON does not contain the defect message.
