import { readFileSync } from "node:fs"
import { join } from "node:path"
import { inferSection } from "../../lib/infer-section.ts"
import { parseContrastFile } from "../../lib/parse-contrast.ts"
import { resolveExampleId } from "../../lib/resolve-example-id.ts"
import { hiddenDependenciesLesson } from "./lessons/hidden-dependencies.ts"
import { promiseEagernessLesson } from "./lessons/promise-eagerness.ts"
import type { TerminalLesson } from "./types.ts"

const REPO_ROOT = join(import.meta.dir, "../../../..")
const CONTRAST_DIR = join(REPO_ROOT, "course/contrasts")
const CONTRAST_FILES = [
  "01-promise-eagerness.md",
  "02-untyped-errors.md",
  "03-hidden-dependencies.md",
  "04-resource-cleanup.md",
  "05-structured-concurrency.md",
] as const

const TITLE_RE = /^#\s+Contrast\s+\d+\s+—\s+(.+)$/m

const interactiveLessons: Record<string, TerminalLesson> = {
  [promiseEagernessLesson.id]: promiseEagernessLesson,
  [hiddenDependenciesLesson.id]: hiddenDependenciesLesson,
}

function contrastTitle(filePath: string): string {
  const source = readFileSync(filePath, "utf8")
  const body = source.replace(/^---[\s\S]*?---\r?\n/, "")
  return body.match(TITLE_RE)?.[1]?.trim() ?? filePath
}

function buildReadOnlyLesson(
  extract: ReturnType<typeof parseContrastFile>,
  title: string,
): TerminalLesson {
  const id = resolveExampleId(extract.meta.visualize)
  const chapter = extract.meta.chapter ? `course/${extract.meta.chapter}` : undefined
  return {
    id,
    name: title,
    description: extract.meta.problem,
    section: inferSection(extract.meta.concept),
    ...(extract.meta.exercise ? { relatedExercise: extract.meta.exercise } : {}),
    prose: [
      extract.meta.defaultTsSolution,
      "",
      `Pitfall: ${extract.meta.plainTsPitfall}`,
      "",
      `Effect win: ${extract.meta.effectWin}`,
      "",
      ...(chapter ? [`Chapter: ${chapter}`] : []),
      "",
      "★ Live terminal execution not wired yet.",
      "Web player: cd tools/visual-effect && bun run dev",
    ],
    code: extract.problemCode ?? extract.effectCode ?? "// see course/contrasts",
    effects: [],
  }
}

const contrastEntries = CONTRAST_FILES.map((file) => {
  const filePath = join(CONTRAST_DIR, file)
  const extract = parseContrastFile(filePath)
  const id = resolveExampleId(extract.meta.visualize)
  const title = contrastTitle(filePath)
  return { extract, id, title, file }
})

const readOnlyLessons: Record<string, TerminalLesson> = Object.fromEntries(
  contrastEntries
    .filter(({ id }) => !(id in interactiveLessons))
    .map(({ extract, title, id }) => [id, buildReadOnlyLesson(extract, title)]),
)

export interface CatalogEntry {
  id: string
  name: string
  description: string
  section: string
  concept: string
  chapter?: string
  exercise?: string
  contrastFile: string
  interactive: boolean
}

export const catalog: ReadonlyArray<CatalogEntry> = contrastEntries.map(({ extract, id, title, file }) => ({
  id,
  name: title,
  description: extract.meta.effectWin,
  section: inferSection(extract.meta.concept),
  concept: extract.meta.concept,
  ...(extract.meta.chapter ? { chapter: extract.meta.chapter } : {}),
  ...(extract.meta.exercise ? { exercise: extract.meta.exercise } : {}),
  contrastFile: file,
  interactive: id in interactiveLessons,
}))

const contrastById = Object.fromEntries(contrastEntries.map(({ extract, id }) => [id, extract]))

export function getTerminalLesson(id: string): TerminalLesson | undefined {
  const lesson = interactiveLessons[id] ?? readOnlyLessons[id]
  if (!lesson) return undefined
  const exercise = contrastById[id]?.meta.exercise
  if (exercise && !lesson.relatedExercise) {
    return { ...lesson, relatedExercise: exercise }
  }
  return lesson
}

export function getInitialLessonId(argv: ReadonlyArray<string>): string | undefined {
  const arg = argv.find((a) => !a.startsWith("-"))
  if (!arg) return undefined
  if (arg.startsWith("exercise:") || arg.includes("/")) return arg
  if (catalog.some((c) => c.id === arg)) return arg
  return arg
}
