# V0 — `visual-effect` study notes (the real schema vs PLAN's)

> Task V0 from [`PLAN.md`](../../PLAN.md): fork `visual-effect`, run it, and document its **real**
> slide schema vs the `Slide[]`/`ProseNode` schema PLAN.md hypothesized. Confirm whether the inline
> `→ result` evaluations are **authored** or **executed**.
>
> Clone: [`tools/visual-effect/`](../visual-effect) — `kitlangton/visual-effect` @ depth-1.

## TL;DR — three findings that change Workstream B

1. **There is no declarative `Slide[]` / `ProseNode` data schema.** A lesson is a **React component**
   (`src/examples/effect-*.tsx`), not JSON. The "contract" is component props, not data.
2. **Inline `→ result` values are EXECUTED, not authored.** Each example wraps a *real* `Effect`
   (with jittered `Effect.sleep` delays) in a `VisualEffect` runtime class that tracks
   `idle → running → completed/failed/interrupted/death` and renders the actual result. PLAN's V3
   ("real execution") is therefore **already how it works** — there's nothing to retrofit.
3. **The "Jump" (V2) already exists** as `effectHighlightMap`: a map from an effect-id to a code
   substring; hovering a node highlights the matching code text and vice-versa.

So PLAN's V1/V3/V4 (author `Slide[]` JSON, then "add real execution", then "generate slides from the
course") are built on a wrong assumption. The real engine is **component + real-Effect + highlight-map**.
Revised plan at the bottom.

---

## Stack

- **Next.js 15 + React 19**, **bun** (the repo's CLAUDE.md: "In this house, we use bun"), Motion
  (Framer-successor) for animation, **Tone.js** for synth sound cues, Biome for lint/format.
- Routing: `app/[exampleId]/page.tsx` renders one example by id; `examples-manifest.ts` is the registry.

## The REAL contract (what an author actually writes)

Each lesson = one component returning `<EffectExample/>`. From `effect-promise.tsx`:

```tsx
export function EffectPromiseExample({ exampleId, index, metadata }: ExampleComponentProps) {
  // 1. wrap a REAL effect in the visual runtime (getWeather runs Effect.gen + Effect.sleep):
  const promiseTask = useVisualEffect("london", () => getWeather("London"));

  // 2. the code shown in the left/right pane is a plain STRING:
  const codeSnippet = `function readTemperature(location) { ... }
const london = readTemperature("London")`;

  // 3. link a code substring to the effect node (this is the "Jump"):
  const taskHighlightMap = useMemo(() => ({
    london: { text: 'readTemperature("London")' },
  }), []);

  return (
    <EffectExample
      name={metadata.name}
      description={metadata.description}
      code={codeSnippet}
      effects={[promiseTask]}          // executed at runtime → result renders live
      effectHighlightMap={taskHighlightMap}
      exampleId={exampleId}
    />
  );
}
```

### `EffectExampleProps` (the actual schema) — `src/components/display/EffectExample.tsx`

```ts
interface EffectHighlight { text: string }

interface EffectExampleProps<A, E> {
  name: string;
  variant?: string;
  description: React.ReactNode;
  code: string;                                    // ← the code pane, a plain string
  effects: Array<VisualEffect<unknown, unknown>>;  // ← REAL effects, run live
  resultEffect?: VisualEffect<A, E>;               // optional composed/aggregate effect
  effectHighlightMap: Record<string, EffectHighlight | undefined>; // ← the "Jump" map
  index?: number;
  showScheduleTimeline?: boolean;                  // schedule/retry timeline visual
  refs?: Array<VisualRef<unknown>>;                // Ref visualizations
  scope?: VisualScope;                             // Scope/finalizer visualizations
  exampleId: string;
}
```

### `ExampleMeta` (the registry entry) — `src/lib/example-types.ts` + `examples-manifest.ts`

```ts
interface ExampleMeta {
  id: string;       // "effect-promise" — matches the route and the component file
  name: string;     // "Effect.promise"
  description: string;
  section: "constructors" | "concurrency" | "error handling" | "schedule" | "ref" | "scope";
  order?: number;
}
```

### `VisualEffect` (why results are executed, not authored) — `src/VisualEffect.ts`

`visualEffect(name, realEffect)` wraps an actual Effect. It tracks execution state, **caches** a
completed result (so re-runs don't re-execute), captures timers, publishes `notify(...)` messages,
and triggers sound on transitions. React subscribes via `useVisualEffectState` /
`useVisualEffectSubscription`. The `→ { temp: 72° }` you see is the **return value of really running
the Effect**, with a random 500–900ms delay — not a string someone typed.

---

## PLAN's hypothesized schema vs reality

| PLAN.md `Slide`/`ProseNode` idea | visual-effect reality |
| --- | --- |
| `Lesson = { id, title, slides: Slide[] }` | `ExampleMeta` in a manifest + one React component per id |
| `Slide.prose: ProseNode[]` (text + term chips) | `description` (ReactNode) + a `code` **string**; no prose-node tree |
| `Slide.code.regions: {id,from,to}[]` (line ranges) | `effectHighlightMap: { effectId: { text } }` — matches a **substring**, not line ranges |
| `Slide.evaluations: {line,result}[]` (authored `→`) | **none** — results come from executing `effects: VisualEffect[]` |
| `Slide.jumps: termId→regionId` | same idea, already built as `effectHighlightMap` (node ↔ code text) |
| Build script reads course → emits `Lesson` JSON (V4) | not applicable as-is; content is code, not data |

**Verdict on "authored vs executed":** **EXECUTED.** The whole tool is execution-first
(CLAUDE.md "Effect-First Design: tasks only run when their effect is executed"). This is a feature,
not a gap — it's exactly the "prove the bug, don't assert it" property PLAN wanted from V3.

---

## What already maps to our 5 contrasts (reuse, don't rebuild)

| Our contrast | Existing example to fork |
| --- | --- |
| 01 Promise eagerness | `effect-promise.tsx` (+ the laziness story is implicit in VisualEffect caching) |
| 02 Untyped errors | `effect-fail.tsx`, `effect-die.tsx`, `effect-validate.tsx` |
| 03 Hidden dependencies | *no R-channel/Layer example exists* — would be net-new |
| 04 Resource cleanup | `effect-acquire-release.tsx`, `effect-add-finalizer.tsx`, `VisualScope` |
| 05 Structured concurrency | `effect-all.tsx`, `effect-all-short-circuit.tsx`, `effect-race.tsx`, `effect-foreach.tsx` |

Gap: there is **no Services/Layers/`R`-channel visualization** — that's the one foundational concept
the upstream tool doesn't cover, and the highest-value net-new lesson for our course.

---

## Revised Workstream B plan (supersedes PLAN V1–V5's schema assumptions)

- **V1 (Wrapping Promises lesson):** add `src/examples/effect-promise-eagerness.tsx` modeled on
  `effect-promise.tsx` — show the eager-Promise bug beside the lazy `Effect.promise` fix, using two
  `VisualEffect`s so the stale-vs-fresh result is *executed* on screen. Register in `examples-manifest.ts`.
- **V2 (Jump):** already provided by `effectHighlightMap`. Just author the map per lesson.
- **V3 (real execution):** already the default. Nothing to do beyond writing the effects.
- **V4 (generate from course):** revise — instead of emitting `Slide[]` JSON, write a thin generator
  that scaffolds an `effect-*.tsx` from a contrast's front-matter (`concept`, `visualize`, code blocks)
  + appends a manifest entry. The course's `visualize:` slug becomes the `ExampleMeta.id`.
- **NEW V-Services:** author the missing `Context.Tag`/`Layer` lesson (our Contrast 03) — needs a small
  new renderer for "provided vs missing dependency", since no upstream example covers `R`.
- **V5 (terminal edition, opentui):** unchanged/optional; same `examples-manifest` content.

## How to run locally

```bash
cd tools/visual-effect
bun install
bun run dev          # Next.js dev server → http://localhost:3000
bun run typecheck    # tsc --noEmit
bun run verify       # biome check + typecheck + vitest
```

(See the run log appended below once `bun install` completes.)
