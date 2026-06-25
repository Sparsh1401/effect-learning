# L3·04 · Atomic transition (all-or-nothing)

**Type:** implementation · **Time:** 25 min · **Bloom:** Analyze

🎯 BUILDING→READY must commit status + logs + artifact **together**. If the commit step fails, the
record must be left exactly as it was — no half-applied state.

🧠 A transaction is all-or-nothing: do the fallible work first, then commit the fully-formed next state
in ONE atomic write. Mutating field-by-field and failing in the middle corrupts the row.

🛠️ **Do:** make `finishBuild(logs, artifact, commit)` apply nothing if `commit` fails, and apply all
three fields if it succeeds.

🔬 **Debug:** the starter writes `status`/`logs` first and runs the fallible `commit` after — a failing
commit leaves a half-built record.

💯 **Stretch:** in real Level 3 this is `sql.withTransaction`. Why does running the fallible step before
the single `Ref.set` give you rollback for free here? What should interruption (not just failure) do?

## Hints

1. Read current state, build the full `next` record purely.
2. Run `commit` BEFORE you write — if it fails, you never reach the write.
3. Commit with a single `Ref.set(ref, next)`, not several `Ref.update`s.

## 🏁 Gate

- [ ] Success → status READY + logs + artifact all set.
- [ ] Commit failure → record unchanged (deep-equal to the original).
