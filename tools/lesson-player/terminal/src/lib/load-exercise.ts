import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import type { ExerciseDetail, ExerciseEntry, PlaybookCheckpoint } from "../types.ts"
import { sanitizeTeachingText } from "./sanitize-playbook.ts"

const TITLE_RE = /^#\s+\d+(?:\.\d+)?\s*·\s*(.+)$/m
const HINTS_RE = /## Staged hints\s*\n([\s\S]*?)(?=\n## |$)/
const CRITERIA_RE = /## Completion criteria\s*\n([\s\S]*?)(?=\n## |$)/

function parseTitle(readme: string, fallback: string): string {
  return readme.match(TITLE_RE)?.[1]?.trim() ?? fallback
}

function parseBulletSection(section: string): string[] {
  return section
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("- [ ]") || line.startsWith("- "))
    .map((line) => line.replace(/^- \[[ x]\]\s*/, "").replace(/^-\s*/, ""))
}

function parseHints(readme: string): string[] {
  const block = readme.match(HINTS_RE)?.[1] ?? ""
  const hints: string[] = []
  for (const line of block.split("\n")) {
    const m = line.match(/^\d+\.\s+\*\*[^*]+\*\*:?\s*(.+)$/)
    if (m?.[1]) hints.push(m[1].trim())
  }
  return hints
}

function parsePlaybook(source: string): {
  readonly intro: string
  readonly checkpoints: ReadonlyArray<PlaybookCheckpoint>
} {
  const text = sanitizeTeachingText(source)
  const lines = text.split("\n")
  const firstCheckpoint = lines.findIndex((line) => /^##\s+/.test(line))

  if (firstCheckpoint === -1) {
    return {
      intro: "",
      checkpoints: [{ title: "Overview", body: text }],
    }
  }

  const intro = sanitizeTeachingText(lines.slice(0, firstCheckpoint).join("\n"))
  const checkpoints: PlaybookCheckpoint[] = []
  let title = ""
  let body: string[] = []

  for (const line of lines.slice(firstCheckpoint)) {
    if (/^##\s+/.test(line)) {
      if (title) {
        checkpoints.push({ title, body: sanitizeTeachingText(body.join("\n")) })
      }
      title = line.replace(/^##\s+/, "").trim()
      body = []
    } else {
      body.push(line)
    }
  }

  if (title) {
    checkpoints.push({ title, body: sanitizeTeachingText(body.join("\n")) })
  }

  return { intro, checkpoints }
}

function parsePrompt(readme: string): string {
  const cut = readme.split(/\n## Staged hints/)[0] ?? readme
  return cut.replace(/^#.+\n/, "").trim()
}

export function loadExerciseDetail(entry: ExerciseEntry): ExerciseDetail {
  const readmePath = join(entry.dirPath, "README.md")
  const readme = existsSync(readmePath) ? readFileSync(readmePath, "utf8") : ""
  const playbookRaw = readFileSync(join(entry.dirPath, "OLD.md"), "utf8")
  const exercisePath = join(entry.dirPath, "exercise.ts")
  const exerciseCode = existsSync(exercisePath)
    ? readFileSync(exercisePath, "utf8")
    : "// exercise.ts not found — create this file"
  const solutionPath = join(entry.dirPath, "solution.ts")
  const solutionCode = existsSync(solutionPath)
    ? readFileSync(solutionPath, "utf8")
    : "// solution.ts not found"

  const criteriaBlock = readme.match(CRITERIA_RE)?.[1] ?? ""
  const playbook = parsePlaybook(playbookRaw)

  return {
    entry,
    playbookRaw,
    playbookIntro: playbook.intro,
    playbookCheckpoints: playbook.checkpoints,
    readme,
    prompt: parsePrompt(readme),
    exerciseCode,
    solutionCode,
    hints: parseHints(readme),
    completionCriteria: parseBulletSection(criteriaBlock),
  }
}

export function exerciseDisplayTitle(entry: ExerciseEntry, readme?: string): string {
  if (readme) return parseTitle(readme, entry.slug)
  const readmePath = join(entry.dirPath, "README.md")
  if (!existsSync(readmePath)) return entry.slug
  return parseTitle(readFileSync(readmePath, "utf8"), entry.slug)
}
