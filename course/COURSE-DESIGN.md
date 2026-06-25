# Course Design — the pedagogical spine (ground zero → mastery)

This document is the **blueprint** the rest of the course follows. It is distilled from how the most
respected courses in _any_ domain are built, not from Effect material. If you're editing the course, make
every module obey this spine.

---

## 1. Where the patterns come from (researched sources)

| Source                                               | The one idea we steal                                                                                                                                                                                 |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **fast.ai** / David Perkins, _Making Learning Whole_ | **Play the whole game first.** Start with a complete, working, real thing end-to-end; _then_ drill the parts. Top-down, not bottom-up.                                                                |
| **Harvard CS50**                                     | **Scaffolded problem sets + two difficulty tracks** (standard vs "hacker"). Detailed specs, walkthroughs, increasing complexity.                                                                      |
| **Josh Comeau — CSS for JS Devs**                    | **Build the correct mental model explicitly**, patient pacing, interactive/worked examples over passive reading.                                                                                      |
| **Kent C. Dodds — Epic React**                       | **Do more than you watch.** Minimal intro, then the student does the work; consistent emoji role-markers; extra-credit (💯) on every exercise.                                                        |
| **The Odin Project / Boot.dev**                      | **Projects interleaved with lessons.** Theory is immediately cashed out in a portfolio-grade build.                                                                                                   |
| **Rustlings + The Rust Book**                        | **Compiler-driven learning.** Small "make it compile / fix the error" reps, mapped 1:1 to book chapters.                                                                                              |
| **Instructional-design theory**                      | **Bloom's taxonomy** (Remember→Understand→Apply→Analyze→Evaluate→Create), **mastery learning** (gates), **spaced repetition / interleaving**, **deliberate practice**, **cognitive-load management**. |

Sources:
[fast.ai teaching philosophy](https://www.fast.ai/posts/2016-10-08-teaching-philosophy.html) ·
[CS50 syllabus](https://cs50.harvard.edu/x/syllabus) ·
[CSS for JS Devs](https://css-for-js.dev/) ·
[Epic React](https://www.epicreact.dev/learn) ·
[The Odin Project](https://www.theodinproject.com/about) ·
[Rustlings](https://rustlings.rust-lang.org/) ·
[Bloom's taxonomy](https://www.valamis.com/hub/blooms-taxonomy).

---

## 2. The seven rules every module must follow

1. **Whole-game first.** The learner sees a working Vlieger end-to-end (Level 0) _before_ foundations.
   Each later module opens with "here's the finished thing; now we earn it."
2. **Do more than you watch.** Prose is the _minimum_ needed to start the exercise. The reps are the course.
3. **One mental model at a time.** Introduce ≤1 genuinely new idea per section (cognitive load). Everything
   else must already be known. Use **worked example → faded example → independent rep**.
4. **Two tracks per exercise.** A **baseline** everyone must pass, and a **💯 stretch** ("hacker") for depth.
5. **Compiler is the first teacher.** Prefer "make it typecheck / fix the broken effect" reps — Effect's
   `E` and `R` channels make wrong code a _type error_, the best feedback loop there is.
6. **Mastery gates, not vibes.** A module isn't done until its self-test + exercises are green. Gates are
   explicit and checkable.
7. **Interleave & revisit.** Every level re-uses earlier concepts in a new context, and **review
   checkpoints** force recall of older material (spaced repetition).

---

## 3. Marker legend (used across all modules)

Consistent cues, Epic-React style, so the learner always knows what's being asked:

| Marker           | Meaning                                                                    |
| ---------------- | -------------------------------------------------------------------------- |
| 🎯 **Objective** | What you'll be able to _do_ (a Bloom verb — see §4).                       |
| 🧠 **Model**     | A mental-model statement to internalize.                                   |
| 🛠️ **Do**        | A required action / baseline exercise.                                     |
| 💯 **Stretch**   | The "hacker-edition" harder version (optional but where mastery is built). |
| 🔬 **Debug**     | A broken-code rep — find and fix it.                                       |
| 💡 **Tip**       | A shortcut or pro-insight.                                                 |
| ⚠️ **Trap**      | A common mistake this step prevents.                                       |
| 🔁 **Recall**    | A spaced-repetition checkpoint pulling forward an earlier concept.         |
| 🏁 **Gate**      | The mastery criteria to pass before moving on.                             |

---

## 4. Bloom's ladder, mapped to the course

Each course phase should target a higher rung. Most courses stall at "Apply"; mastery requires
**Analyze / Evaluate / Create**.

| Bloom level  | Verb           | Where it lives here                                                                     |
| ------------ | -------------- | --------------------------------------------------------------------------------------- |
| Remember     | name, list     | Concept-checks (00, 01) — name the channels                                             |
| Understand   | explain        | "Explain it back" prompts; mental-model statements                                      |
| Apply        | implement      | Exercises 01–02; Levels 1–2                                                             |
| **Analyze**  | trace, compare | "Why is this retry unsafe?" (debug reps); compare `gen` vs `pipe`, neverthrow vs Effect |
| **Evaluate** | review, judge  | **Code-review reps** ("you'd get paged at 3am because…"); choose between two designs    |
| **Create**   | design, build  | Levels 3–5; the Lalph/MCP builds; the capstone                                          |

**Action:** every module's 🎯 objective is phrased with a Bloom verb, and every level includes at least one
Analyze (trace/compare) and one Evaluate (review/judge) rep — not just Apply.

---

## 5. The restructured spine (what changes vs today)

Today the course is already strong: spiral 5×-build, staged hints, completion criteria, real case studies.
The gaps are **whole-game-first**, **difficulty tracks**, **explicit review checkpoints**, **Bloom higher-order
reps**, and **complete exercise coverage**. The target structure:

```
PHASE 0 — PLAY THE WHOLE GAME   (new)
  00.5 · whole-game speedrun: clone-run a minimal working Vlieger in one sitting,
         no understanding required. Motivation + a map of the territory.

PHASE 1 — THE PARTS YOU JUST USED   (existing 00–02, lightly re-pointed)
  00 mental model · 01 foundations · 02 services & layers
  + 🔁 Recall checkpoints, 💯 stretch on each exercise, 🔬 debug reps

PHASE 2 — BUILD IT FOR REAL, 5×   (existing 03–07, the spiral)
  L1 minimal · L2 modular · L3 durable · L4 scalable · L5 vercel-grade
  + each level ends with a CODE-REVIEW rep (Evaluate) and a 🔁 review checkpoint

PHASE 3 — FRONTIERS   (existing 08–13)
  RPC/runtime · cluster · IaC · AI+Lalph · capstone harness · MCP server

PHASE 4 — MASTERY   (new capstone assessment)
  A from-scratch build under constraints + a written rubric the learner self-scores.
  Spaced-repetition final review across all phases.
```

### Concrete backlog (prioritised)

1. **Add Phase 0 whole-game module** (`00.5-whole-game.md`) + a `examples/whole-game/` runnable mini-Vlieger.
2. **Exercise coverage to 100%** — scaffold the missing `exercises/03-level1` (run-fake-build exists), and
   `exercises/05..13` folders referenced by specs (Levels 3–5, RPC, cluster, AI, MCP) with
   `README.md` + `exercise.ts` + `solution.ts` + `exercise.test.ts`.
3. **Add 💯 stretch + 🔬 debug rep to every existing exercise** (two-track, compiler-driven).
4. **Add a CODE-REVIEW rep per level** (Evaluate rung): give the learner a plausible-but-wrong PR; they
   must find the resource leak / unsafe retry / leaked error and justify the fix.
5. **Add 🔁 review checkpoints** at the end of each phase (interleaved recall of prior modules).
6. **Add a dedicated `Schema` module** — Effect's second pillar, currently taught piecemeal — and a
   `Stream` + `TestClock` testing module.
7. **Add Phase 4 capstone** with a scoring rubric (correctness of `E`, resource safety, concurrency,
   idempotency, observability) — the same lens the reviews use.
8. **Tag every module objective with a Bloom verb** and ensure higher-order reps exist.

---

## 6. The mastery rubric (used by reviews _and_ the capstone)

Every build is judged on the same five axes — this is the "paged at 3am" lens made explicit, and it
doubles as the capstone score sheet:

| Axis                    | Question                                                                  | Pass bar                                                        |
| ----------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------- |
| **Error channel**       | Is every expected failure a tagged `E`? Any leaked defect?                | No untyped throws on the happy path; defects only for true bugs |
| **Resource safety**     | Is every resource in a `Scope`, released on success/failure/interruption? | No unreleased acquire; finalizers proven                        |
| **Concurrency**         | Bounded? Interruptible? Free of races on shared `Ref`?                    | No unbounded fan-out; no lost-update race                       |
| **Idempotency / retry** | Is only safe-to-retry work retried? Idempotent writes?                    | No retry of validation/authz/non-idempotent writes              |
| **Observability**       | Spans + structured logs + metrics, correlated?                            | A failure is traceable end-to-end                               |

---

## 7. How to apply this when editing a module

- Open with 🎯 (Bloom verb) + 🧠 model + the whole-game pointer.
- Keep prose lean; move effort into 🛠️ Do / 💯 Stretch / 🔬 Debug.
- Use worked-example → faded → independent within a section.
- Close with 🔁 Recall (prior concept) and 🏁 Gate (mastery criteria).
- Make sure at least one Analyze and one Evaluate rep exist per level.
