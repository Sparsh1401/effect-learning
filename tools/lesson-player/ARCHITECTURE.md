# Lesson Player Architecture

> **Purpose.** This document is the implementation blueprint for completing `PLAN.md` Workstreams A–C.
> It ties together `course/contrasts/`, `exercises/**/OLD.md`, the forked
> [`tools/visual-effect/`](../visual-effect/), and the capstone in
> [`tools/better-auth-example/`](../better-auth-example/).
>
> **V0 finding (authoritative):** There is **no `Slide[]` JSON schema**. Lessons are React components
> that wrap **real** `Effect`s in a `VisualEffect` runtime. See [`NOTES.md`](./NOTES.md).

---

## 1 · System overview

The repo teaches Effect through three linked surfaces:

| Surface | Location | Role |
| --- | --- | --- |
| **Contrasts** | `course/contrasts/NN-*.md` | Canonical 13-movement lessons with YAML front-matter (machine-readable contract) |
| **Exercises** | `exercises/**/{OLD.md, exercise.ts, solution.ts}` | Hands-on reps; `OLD.md` is the plain-TS → thunk → Effect bridge |
| **Lesson player** | `tools/visual-effect/` | Interactive two-pane player: prose + code, live execution, Jump highlights |
| **Capstone** | `tools/better-auth-example/` + `course/14-better-auth-capstone.md` | Application-scale contrast (Layer, HttpApi, middleware) |

`tools/lesson-player/` is **not** a second player fork. It is the **course-integration layer**:
shared types, slug resolution, scaffold generator, and docs that connect markdown content to
`visual-effect`'s component model.

```mermaid
flowchart TB
  subgraph Content["Workstream A — Course content"]
    T["_triptych-template.md"]
    C["course/contrasts/*.md<br/>front-matter contract"]
    CH["course/chapters/*.md"]
    O["exercises/**/OLD.md"]
    E["exercises/**/exercise.ts"]
    T --> C
    C --> CH
    C --> O
    O --> E
  end

  subgraph Player["Workstream B — Lesson player"]
    VE["tools/visual-effect/<br/>React + VisualEffect runtime"]
    MAN["examples-manifest.ts"]
    EX["src/examples/effect-*.tsx"]
    LP["tools/lesson-player/<br/>types, resolver, scaffold"]
    C -->|"visualize: slug"| LP
    LP -->|"resolveExampleId()"| MAN
    LP -->|"scaffold-from-contrast.ts"| EX
    EX --> VE
    MAN --> VE
  end

  subgraph Capstone["Workstream C — Real-world"]
    BA["tools/better-auth-example/"]
    CS["course/CASE-STUDIES.md §4"]
    CAP["course/14-better-auth-capstone.md"]
    BA --> CS --> CAP
    C -->|"Contrast 03 R-channel"| CAP
  end

  CH -->|"links"| C
  O -->|"drills concept"| E
  EX -->|"▶ Watch it run"| C
  CAP -->|"references"| C
  CAP -->|"references"| O
```

**North star:** A learner reads a contrast (plain TS fails) → watches it execute in the player →
practices in an exercise whose `OLD.md` uses the same pain story → sees the pattern at scale in the
capstone.

---

## 2 · Content pipeline

### 2.1 Contrast front-matter (source of truth)

Every contrast file under `course/contrasts/` begins with YAML defined in
[`course/_triptych-template.md`](../../course/_triptych-template.md) and indexed in
[`course/contrasts/README.md`](../../course/contrasts/README.md).

| Key | Used by | Purpose |
| --- | --- | --- |
| `concept` | chapters, PATTERNS, player description | One Effect idea |
| `problem` | player `description`, scaffold | Real-world job |
| `defaultTsSolution` | OLD.md voice, scaffold prose | Fair TS baseline |
| `plainTsPitfall` | contrast §5, player narrative | Named bug/leak/lie |
| `effectWin` | contrast §6/9, player narrative | Specific guarantee |
| `tradeoffs` | contrast §12 | Honest cost |
| `whenNotToUseEffect` | contrast §13 | When TS wins |
| `visualize` | player slug → `ExampleMeta.id` | Links prose to interactive lesson |
| `chapter` | cross-links | Where concept is taught |
| `exercise` | cross-links | Where learner drills |
| `status` | contrasts README | `draft \| reviewed \| published` |

**13-movement body** (sections 1–13 + tiny exercise in §14) is human prose. Agents scaffold from
front-matter + code blocks; authors fill execution details.

### 2.2 `visualize:` slug → player route

Contrasts use slugs like `lessons/promise-eagerness`. The player registry uses ids like
`effect-promise-eagerness`. Resolution lives in one place:

```
lessons/<slug>  →  effect-<slug>
```

| Contrast file | `visualize:` | `ExampleMeta.id` | Example component |
| --- | --- | --- | --- |
| `01-promise-eagerness.md` | `lessons/promise-eagerness` | `effect-promise-eagerness` | `effect-promise-eagerness.tsx` |
| `02-untyped-errors.md` | `lessons/untyped-errors` | `effect-untyped-errors` | fork `effect-fail.tsx` |
| `03-hidden-dependencies.md` | `lessons/hidden-dependencies` | `effect-hidden-dependencies` | **net-new** |
| `04-resource-cleanup.md` | `lessons/resource-cleanup` | `effect-resource-cleanup` | fork `effect-acquire-release.tsx` |
| `05-structured-concurrency.md` | `lessons/structured-concurrency` | `effect-structured-concurrency` | fork `effect-all-short-circuit.tsx` |

Implement resolver at `tools/lesson-player/lib/resolve-example-id.ts`:

```ts
/** "lessons/promise-eagerness" → "effect-promise-eagerness" */
export function resolveExampleId(visualize: string): string
export function resolveVisualizeSlug(exampleId: string): string  // inverse, for links
```

Player URL (existing Next.js routing): `http://localhost:3000/<exampleId>` via
[`tools/visual-effect/app/[exampleId]/page.tsx`](../visual-effect/app/[exampleId]/page.tsx).

Contrast prose links use the human slug; the resolver converts at build/link time:

```md
▶ **Watch it run:** [`lessons/promise-eagerness`](../../tools/visual-effect#effect-promise-eagerness)
```

### 2.3 OLD.md → exercise.ts flow

`OLD.md` is the **exercise teaching file** — one per folder, never split across legacy
`plain-ts.ts` + `WHY-EFFECT.md`. Canonical format:
[`exercises/01-foundations/01-name-the-channels/OLD.md`](../../exercises/01-foundations/01-name-the-channels/OLD.md).

```
Contrast (concept + pain story)
    ↓ same problem, more depth
OLD.md (problem → default TS → what breaks → thunk bridge → Effect mapping)
    ↓ learner implements
exercise.ts (RED stub, TODO comments, tests define behavior)
    ↓ after GREEN
solution.ts
```

**OLD.md does not drive the player.** It reuses the contrast's pain vocabulary and links back:

```md
See [Contrast 03 — Hidden dependencies](../../course/contrasts/03-hidden-dependencies.md).
▶ Watch: `lessons/hidden-dependencies`
```

**Deriving OLD.md:** Read `exercise.ts` + `README.md` + nearest contrast. Match voice in
[`course/PATTERNS.md`](../../course/PATTERNS.md). Do **not** modify `exercise.ts`, `solution.ts`,
or tests.

### 2.4 Content → player bridge (data flow)

```mermaid
sequenceDiagram
  participant MD as contrast.md
  participant FM as front-matter parser
  participant SC as scaffold-from-contrast.ts
  participant TSX as effect-*.tsx
  participant MAN as examples-manifest.ts
  participant APP as AppContent.tsx
  participant UI as EffectExample

  MD->>FM: parse YAML + code blocks
  FM->>SC: ContrastMeta
  SC->>TSX: emit starter component
  SC->>MAN: emit manifest snippet (stdout or --write)
  Note over TSX: author adds VisualEffects + highlightMap
  TSX->>APP: register in exampleComponentById
  MAN->>APP: examplesManifest entry
  APP->>UI: props: code, effects[], effectHighlightMap
  UI->>UI: execute real Effects, render results
```

---

## 3 · Player extension points

The forked player is `tools/visual-effect/`. **`tools/lesson-player/`** adds course-specific tooling
around it — do not duplicate the UI shell.

### 3.1 Adding a new lesson (manual checklist)

1. **Create component** — `tools/visual-effect/src/examples/effect-<slug>.tsx`
   - Export `function Effect<Name>Example({ exampleId, index, metadata }: ExampleComponentProps)`
   - Default export the same component (existing convention)
2. **Wire VisualEffects** — `useVisualEffect(id, () => realEffect)` from
   [`src/hooks/useVisualEffects.ts`](../visual-effect/src/hooks/useVisualEffects.ts)
3. **Pass props to `EffectExample`** — from
   [`src/components/display/EffectExample.tsx`](../visual-effect/src/components/display/EffectExample.tsx):
   - `code: string` — display-only snippet (may differ slightly from runnable contrast code)
   - `effects: VisualEffect[]` — executed live; results render as `→ { … }`
   - `effectHighlightMap: Record<string, { text: string }>` — Jump: hover node ↔ code substring
   - Optional: `resultEffect`, `scope`, `refs`, `showScheduleTimeline`, `configurationPanel`
4. **Register metadata** — append to
   [`src/lib/examples-manifest.ts`](../visual-effect/src/lib/examples-manifest.ts)
5. **Register component** — import + entry in `exampleComponentById` in
   [`src/AppContent.tsx`](../visual-effect/src/AppContent.tsx) (required today; see §3.4)
6. **Set contrast `visualize:`** — `lessons/<slug>` matching resolver
7. **Verify** — `cd tools/visual-effect && bun run typecheck`

### 3.2 Fork vs build net-new

| Contrast | Strategy | Fork from |
| --- | --- | --- |
| 01 Promise eagerness | Fork + extend | `effect-promise.tsx` — add second VisualEffect for stale vs fresh |
| 02 Untyped errors | Fork | `effect-fail.tsx`, `effect-die.tsx`, or `effect-validate.tsx` |
| 03 Hidden dependencies | **Net-new** | No upstream R/Layer viz — see §5 |
| 04 Resource cleanup | Fork | `effect-acquire-release.tsx` + `VisualScope` |
| 05 Structured concurrency | Fork | `effect-all-short-circuit.tsx`, `effect-race.tsx` |

### 3.3 What already exists (do not rebuild)

| Feature | Location | Notes |
| --- | --- | --- |
| Jump (term ↔ code) | `effectHighlightMap` | V2 complete |
| Live execution | `VisualEffect` + `useVisualEffect` | V3 complete — results are **not** authored strings |
| Scope/finalizers UI | `VisualScope`, `ScopeStack` | Use for contrast 04 |
| Schedule timeline | `showScheduleTimeline` | Retry/repeat lessons |
| Ref visualization | `refs` prop | Counter lessons |
| Registry + routing | `examples-manifest.ts`, `app/[exampleId]/` | Single source of truth |

### 3.4 Recommended registration improvement (optional refactor)

Today every example requires **two** manual edits (`examples-manifest.ts` + `AppContent.tsx`).
Optional follow-up (not blocking batches):

- Add `tools/visual-effect/src/examples/index.ts` with `export { default as "effect-foo" } …`
- Replace `exampleComponentById` literal with dynamic `import()` keyed by manifest id
- Scaffold generator emits all three: `.tsx`, manifest row, index export

Until then, Batch 7/8/9 agents must edit both files.

---

## 4 · V4 scaffold generator design

**Script:** `tools/lesson-player/scaffold-from-contrast.ts`  
**Runtime:** `bun tools/lesson-player/scaffold-from-contrast.ts <path> [flags]`

### 4.1 CLI interface

```
Usage:
  bun tools/lesson-player/scaffold-from-contrast.ts <contrast.md> [options]

Options:
  --write              Write effect-*.tsx to tools/visual-effect/src/examples/
  --register           Also print AppContent.tsx import + map entry

Default (no flags): print scaffold preview to stdout; use --write to emit the component file.

Examples:
  bun tools/lesson-player/scaffold-from-contrast.ts course/contrasts/01-promise-eagerness.md
  bun tools/lesson-player/scaffold-from-contrast.ts course/contrasts/03-hidden-dependencies.md --write
```

### 4.2 Input

| Input | Source |
| --- | --- |
| Contrast file path | CLI arg |
| `ContrastMeta` | YAML front-matter (see §8) |
| Code blocks | First `ts` block → "problem" snippet; first `fix`/`effect` block → Effect snippet (heuristic: block after "SMALLEST EFFECT" or second `ts` block) |
| `exampleId` | `resolveExampleId(meta.visualize)` |

### 4.3 Output

| Output | Path | Contents |
| --- | --- | --- |
| Starter component | `tools/visual-effect/src/examples/{exampleId}.tsx` | Component shell with TODO markers |
| Manifest snippet | stdout or patched file | `ExampleMeta` object |
| Registration snippet | stdout | Import line + `exampleComponentById` entry |

### 4.4 Template structure

Template: inline in `scaffold-from-contrast.ts` (`buildScaffold` string template)

Emitted component shape (matches `effect-promise.tsx`):

```tsx
"use client"

import { useMemo } from "react"
import { EffectExample } from "@/components/display"
import { useVisualEffect } from "@/hooks/useVisualEffects"
import type { ExampleComponentProps } from "@/lib/example-types"
// TODO: import { Effect } from "effect"

export function Effect{{PascalName}}Example({ exampleId, index, metadata }: ExampleComponentProps) {
  // TODO: replace with real Effects from contrast code
  const taskA = useVisualEffect("task-a", () => /* Effect.succeed("TODO") */)

  const codeSnippet = `{{escapedProblemCodeBlock}}`

  const taskHighlightMap = useMemo(
    () => ({
      "task-a": { text: "{{highlightSubstring}}" }, // TODO
    }),
    [],
  )

  return (
    <EffectExample
      name={metadata.name}
      description={metadata.description}
      code={codeSnippet}
      effects={useMemo(() => [taskA], [taskA])}
      effectHighlightMap={taskHighlightMap}
      exampleId={exampleId}
    />
  )
}

export default Effect{{PascalName}}Example
```

**Manifest snippet** (stdout):

```ts
{
  id: "{{exampleId}}",
  name: "{{concept}}",
  description: "{{effectWin}}",
  section: "{{inferredSection}}",  // map concept → section; default "constructors"
},
```

### 4.5 Supporting modules

| File | Purpose |
| --- | --- |
| `tools/lesson-player/lib/parse-contrast.ts` | Read file, extract front-matter + code blocks |
| `tools/lesson-player/lib/resolve-example-id.ts` | `visualize` ↔ `exampleId` |
| `tools/lesson-player/lib/infer-section.ts` | Map `concept` to manifest `section` |
| `scaffold-from-contrast.ts` `buildScaffold()` | Inline string template (no separate template file) |

### 4.6 Explicit non-goals

- **Do not emit `Slide[]` JSON or `ProseNode` trees**
- **Do not emit authored `→ result` strings** — results come from `VisualEffect` execution
- **Do not auto-generate working VisualEffects** — scaffold leaves `TODO`; author implements real Effects

---

## 5 · V-Services — R channel / Layer visualization

**File:** `tools/visual-effect/src/examples/effect-hidden-dependencies.tsx`  
**Registry id:** `effect-hidden-dependencies`  
**Contrast:** [`course/contrasts/03-hidden-dependencies.md`](../../course/contrasts/03-hidden-dependencies.md)

No upstream example exists. Minimal design: two side-by-side runs of the **same** `getUser` effect —
one without `provide` (fails), one with `DatabaseTest` (succeeds).

### 5.1 Effect layer (runtime)

Reuse contrast 03 code:

```ts
class Database extends Context.Tag("app/Database")<Database, { query: (sql: string) => Effect<...> }>() {}

const getUser = (id: string) =>
  Effect.gen(function* () {
    const db = yield* Database
    return yield* db.query(`SELECT ...`)
  })

const DatabaseTest = Layer.succeed(Database, { query: () => Effect.succeed({ id: "u1", name: "Ada (fake)" }) })
```

Two `useVisualEffect` instances:

| Node id | Effect passed to runner | Expected outcome |
| --- | --- | --- |
| `missing-r` | `getUser("u1")` — **no** `provide` (cast at demo boundary) | `failed` — e.g. `Service not found: app/Database` |
| `provided-r` | `getUser("u1").pipe(Effect.provide(DatabaseTest))` | `completed` — `{ id, name }` |

Use `Effect.runPromiseExit` or catch inside the VisualEffect factory so missing `R` surfaces as
`failed` state (not an uncaught defect). Map the error message in the UI.

### 5.2 Minimal UI (no new renderer required)

Use existing **multi-effect + result** layout in `EffectExample`:

```
[ missing-r: FAILED ]  →  [ getUser without Layer ]
[ provided-r: OK ]     →  [ getUser + DatabaseTest ]
         ↓ code pane with getUser + Layer.succeed highlightMap
```

Props:

- `effects={[missingTask, providedTask]}` — two input nodes
- No `resultEffect` (both are self-contained demonstrations)
- `effectHighlightMap`:
  - `missing-r` → `{ text: "yield* Database" }`
  - `provided-r` → `{ text: "Effect.provide(DatabaseTest)" }`

**Optional `configurationPanel`:** toggle between `DatabaseTest` and `DatabaseLive` labels to
reinforce "same logic, different Layer" — reuse pattern from schedule examples if needed.

### 5.3 Future enhancement (not Batch 8)

A dedicated `VisualLayer` component (stack of provided tags) would clarify `R` for complex
composition — defer until contrast 03 lesson proves insufficient.

### 5.4 Manifest entry

```ts
{
  id: "effect-hidden-dependencies",
  name: "Context.Tag + Layer",
  description: "Dependencies live in R; provide a Layer or fail",
  section: "constructors",  // or add "services" section to ExampleMeta if desired
},
```

If adding a new `section` value, update `ExampleMeta.section` union in
[`example-types.ts`](../visual-effect/src/lib/example-types.ts) and sidebar grouping in
`NavigationSidebar`.

---

## 6 · Directory structure

### 6.1 Current

```
tools/lesson-player/
└── NOTES.md          # V0 study notes
```

### 6.2 Recommended final layout

```
tools/lesson-player/
├── ARCHITECTURE.md              # this document
├── NOTES.md                     # V0 findings (keep)
├── README.md                    # how to run player + scaffold (short)
├── scaffold-from-contrast.ts    # Batch 9 CLI entry
├── lib/
│   ├── types.ts                 # ContrastMeta, LessonScaffold, etc. (§8)
│   ├── parse-contrast.ts        # YAML + markdown code-block extraction
│   ├── resolve-example-id.ts    # visualize slug ↔ exampleId
│   └── infer-section.ts         # concept → manifest section
└── templates/
    └── effect-example.tsx.template
```

**Player app (unchanged home):**

```
tools/visual-effect/             # forked kitlangton/visual-effect
├── src/examples/effect-*.tsx    # one component per lesson (+ course additions)
├── src/lib/examples-manifest.ts
├── src/AppContent.tsx           # exampleComponentById registry
└── app/[exampleId]/page.tsx     # Next.js static routes
```

**Course content (unchanged layout):**

```
course/
├── _triptych-template.md
├── contrasts/{01..05}-*.md
├── contrasts/README.md
├── chapters/
├── CASE-STUDIES.md              # + §4 Better Auth (Batch 10)
└── 14-better-auth-capstone.md   # Batch 11

exercises/
└── NN-module/NN-topic/
    ├── OLD.md                   # teaching file (Batches 3–6)
    ├── exercise.ts
    ├── solution.ts
    └── README.md
```

---

## 7 · Build order — batch dependency graph

```mermaid
flowchart LR
  B1["Batch 1<br/>Retrofit contrasts 03–05"]
  B3["Batches 3–6<br/>62× OLD.md"]
  B7["Batch 7<br/>effect-promise-eagerness"]
  B8["Batch 8<br/>effect-hidden-dependencies"]
  B9["Batch 9<br/>scaffold generator"]
  B10["Batch 10<br/>CASE-STUDIES §4"]
  B11["Batch 11<br/>capstone chapter"]

  B1 --> B8
  B1 --> B11
  B7 --> B9
  B8 --> B9
  B1 --> B9
  B10 --> B11
  B3 -.->|"parallel, no hard deps"| B7
  B3 -.-> B10
```

| Batch | Blocks | Blocked by | Notes |
| --- | --- | --- | --- |
| **1** — Retrofit contrasts 03–05 | 8, 9, 11 | — | Stabilizes front-matter + code for scaffold + V-Services |
| **3–6** — OLD.md (62 folders) | — | — | Fully parallel with B, C; only needs canonical OLD.md |
| **7** — Promise eagerness viz | 9 | — | First course-native example; proves fork pattern |
| **8** — Hidden dependencies viz | 9 | **1** (contrast 03 body stable) | Net-new R channel UI |
| **9** — Scaffold generator | — | **7, 8** (2+ examples to generalize) | Can start parser earlier; template needs real examples |
| **10** — CASE-STUDIES map | 11 | — | Independent of player |
| **11** — Capstone chapter | — | **10**, **1** (contrast 03 final) | Links contrasts + case study |

**Batch 2** (02-services OLD.md) is ✅ complete.

**Priority spine (PLAN):** 1 → 3 → 4 → 5 → 6 (content) and 7 → 8 → 9 (player) and 10 → 11 (capstone).

---

## 8 · Interfaces and types

Shared types live in `tools/lesson-player/lib/types.ts`. Import from scaffold and (optionally) future
course tooling.

```ts
/** Parsed YAML from course/contrasts/*.md */
export interface ContrastMeta {
  concept: string
  problem: string
  defaultTsSolution: string
  plainTsPitfall: string
  effectWin: string
  tradeoffs: string
  whenNotToUseEffect: string
  visualize: string              // e.g. "lessons/promise-eagerness"
  chapter?: string
  exercise?: string
  status?: "draft" | "reviewed" | "published"
}

/** Extracted markdown artifacts for scaffolding */
export interface ContrastExtract {
  meta: ContrastMeta
  problemCode?: string           // first runnable TS block
  effectCode?: string            // Effect fix block
  filePath: string
}

/** Output of scaffold-from-contrast.ts */
export interface LessonScaffold {
  exampleId: string              // "effect-promise-eagerness"
  componentName: string            // "EffectPromiseEagernessExample"
  componentPath: string            // absolute path to .tsx
  manifestEntry: ExampleMetaDraft
  registration: {
    importLine: string
    mapEntry: string               // '"effect-foo": EffectFoo,'
  }
  componentSource: string
}

/** Manifest row before hand-tuning section/name */
export interface ExampleMetaDraft {
  id: string
  name: string
  description: string
  section: ExampleSection
  variant?: string
}

export type ExampleSection =
  | "constructors"
  | "concurrency"
  | "error handling"
  | "schedule"
  | "ref"
  | "scope"

/** Bridge: contrast front-matter → player props (author fills effects) */
export interface EffectExampleDraft {
  name: string
  description: string              // from problem + effectWin
  code: string
  effectNodeIds: string[]            // suggested useVisualEffect ids
  effectHighlightMap: Record<string, { text: string }>
  exampleId: string
}

/** OLD.md front-matter (optional future: parse exercise teaching files) */
export interface OldMdLink {
  contrastPath?: string              // ../../course/contrasts/NN-*.md
  visualize?: string
  exercisePath: string
}

/** Re-export player types for cross-package consistency (type-only imports) */
export type { ExampleMeta, ExampleComponentProps } from "../../visual-effect/src/lib/example-types"
export type { EffectHighlight, EffectExampleProps } from "../../visual-effect/src/components/display/EffectExample"
```

**Slug helpers** (`resolve-example-id.ts`):

```ts
export function resolveExampleId(visualize: string): string {
  const slug = visualize.replace(/^lessons\//, "")
  return `effect-${slug}`
}

export function resolveVisualizeSlug(exampleId: string): string {
  const slug = exampleId.replace(/^effect-/, "")
  return `lessons/${slug}`
}

export function examplePlayerUrl(exampleId: string, base = "http://localhost:3000"): string {
  return `${base}/${exampleId}`
}
```

---

## 9 · Small-model execution guidance

### 9.1 Parallel safe (assign to different agents simultaneously)

| Batch | Folders / scope | Isolation |
| --- | --- | --- |
| **3** | `exercises/03-level1/*`, `04-level2/*` (9) | One OLD.md per folder, no shared files |
| **4** | `05-level3/*`, `06-level4/*` (10) | Same |
| **5** | `06.5-schedules/*`, `07-level5/*` (11) | Same |
| **6** | `08-*` through `13-mcp-server/*` (31) | Same; split 6a/6b if needed |
| **7** | `effect-promise-eagerness.tsx` | Only touches `tools/visual-effect/` |
| **10** | `course/CASE-STUDIES.md` append | Read-only on better-auth clone |

### 9.2 Sequential (hard dependencies)

| Order | Batch | Reason |
| --- | --- | --- |
| 1 | **1** | Contrast 03–05 must match triptych before V-Services + capstone cite them |
| 2 | **8** | Depends on stable contrast 03 content |
| 3 | **9** | Generator needs 2+ course examples (7 + 8) to validate template |
| 4 | **10 → 11** | Capstone references CASE-STUDIES §4 |

Batches **3–6** can run **in parallel with 7–8** — no file conflicts.

### 9.3 Agent prompt checklist (every batch)

1. Read files named in PLAN batch prompt first
2. Match voice: `01-promise-eagerness.md`, `01-name-the-channels/OLD.md`
3. Run demos: `./node_modules/.bin/tsx` (repo root) for course; `bun run typecheck` in visual-effect
4. **Do not** invent `Slide[]` JSON
5. Stop when batch scope is done — do not start next batch

### 9.4 Verification commands

```bash
# Course Effect snippets (from repo root)
./node_modules/.bin/tsx path/to/fix.ts

# Exercise suite
npx vitest run exercises

# Player
cd tools/visual-effect && bun run typecheck && bun run verify

# Scaffold (after Batch 9)
bun tools/lesson-player/scaffold-from-contrast.ts course/contrasts/01-promise-eagerness.md
```

---

## Appendix A · Starter contrast → player mapping (full)

| # | Contrast | `visualize` | `exampleId` | Batch | Upstream fork |
| --- | --- | --- | --- | --- | --- |
| 01 | promise-eagerness | `lessons/promise-eagerness` | `effect-promise-eagerness` | 7 | `effect-promise.tsx` |
| 02 | untyped-errors | `lessons/untyped-errors` | `effect-untyped-errors` | post-9 | `effect-fail.tsx` |
| 03 | hidden-dependencies | `lessons/hidden-dependencies` | `effect-hidden-dependencies` | 8 | net-new |
| 04 | resource-cleanup | `lessons/resource-cleanup` | `effect-resource-cleanup` | post-9 | `effect-acquire-release.tsx` |
| 05 | structured-concurrency | `lessons/structured-concurrency` | `effect-structured-concurrency` | post-9 | `effect-all-short-circuit.tsx` |

## Appendix B · Related documents

- [`PLAN.md`](../../PLAN.md) — execution TODO + batch prompts
- [`NOTES.md`](./NOTES.md) — V0 visual-effect study
- [`course/_triptych-template.md`](../../course/_triptych-template.md) — 13-movement contract
- [`course/contrasts/README.md`](../../course/contrasts/README.md) — front-matter index
- [`tools/visual-effect/src/components/display/EffectExample.tsx`](../visual-effect/src/components/display/EffectExample.tsx) — player props
- [`tools/visual-effect/src/lib/examples-manifest.ts`](../visual-effect/src/lib/examples-manifest.ts) — registry
