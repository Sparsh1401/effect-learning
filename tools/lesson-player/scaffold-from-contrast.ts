#!/usr/bin/env bun
/**
 * Scaffold a visual-effect example from a course contrast file.
 * Usage: bun tools/lesson-player/scaffold-from-contrast.ts <contrast.md> [--write] [--register]
 */
import { writeFileSync } from "node:fs"
import { basename, join } from "node:path"
import { inferSection } from "./lib/infer-section"
import { parseContrastFile } from "./lib/parse-contrast"
import { resolveExampleId } from "./lib/resolve-example-id"
import type { LessonScaffold } from "./lib/types"

function toPascalCase(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("")
}

function escapeTemplateLiteral(code: string): string {
  return code
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${")
}

function buildScaffold(extract: ReturnType<typeof parseContrastFile>): LessonScaffold {
  const exampleId = resolveExampleId(extract.meta.visualize)
  const slug = exampleId.replace(/^effect-/, "")
  const pascal = toPascalCase(slug)
  const componentName = `Effect${pascal}Example`
  const registrationName = componentName.replace(/Example$/, "")
  const componentPath = join("tools/visual-effect/src/examples", `${exampleId}.tsx`)
  const problemCode = extract.problemCode ?? "// TODO: paste problem code from contrast"
  const highlight = problemCode.split("\n").find((l) => l.trim() && !l.trim().startsWith("//"))?.trim() ?? "TODO"

  const componentSource = `"use client"

import { useMemo } from "react"
import { EffectExample } from "@/components/display"
import { useVisualEffect } from "@/hooks/useVisualEffects"
import type { ExampleComponentProps } from "@/lib/example-types"
// TODO: import { Effect } from "effect" and wire real VisualEffects from contrast

export function ${componentName}({ exampleId, index, metadata }: ExampleComponentProps) {
  const taskA = useVisualEffect("task-a", () => {
    throw new Error("TODO: replace with real Effect from ${basename(extract.filePath)}")
  })

  const codeSnippet = \`${escapeTemplateLiteral(problemCode)}\`

  const taskHighlightMap = useMemo(
    () => ({
      "task-a": { text: ${JSON.stringify(highlight.slice(0, 60))} },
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

export default ${componentName}
`

  const manifestEntry = {
    id: exampleId,
    name: extract.meta.concept,
    description: extract.meta.effectWin,
    section: inferSection(extract.meta.concept),
  }

  return {
    exampleId,
    componentName,
    componentPath,
    manifestEntry,
    registration: {
      importLine: `import ${registrationName} from "@/examples/${exampleId}"`,
      mapEntry: `  "${exampleId}": ${registrationName},`,
    },
    componentSource,
  }
}

const args = process.argv.slice(2)
const contrastPath = args.find((a) => !a.startsWith("--"))
if (!contrastPath) {
  console.error("Usage: bun scaffold-from-contrast.ts <contrast.md> [--write] [--register]")
  process.exit(1)
}

const write = args.includes("--write")
const register = args.includes("--register")
const extract = parseContrastFile(contrastPath)
const scaffold = buildScaffold(extract)

console.log(`# Scaffold for ${contrastPath}`)
console.log(`exampleId: ${scaffold.exampleId}`)
console.log(`component: ${scaffold.componentPath}`)
console.log("")
console.log("## Manifest entry")
console.log(JSON.stringify(scaffold.manifestEntry, null, 2))
console.log("")
if (register) {
  console.log("## AppContent.tsx")
  console.log(scaffold.registration.importLine)
  console.log(scaffold.registration.mapEntry)
  console.log("")
}
console.log("## Component preview (first 20 lines)")
console.log(scaffold.componentSource.split("\n").slice(0, 20).join("\n"))
console.log("...")

if (write) {
  writeFileSync(scaffold.componentPath, scaffold.componentSource)
  console.log(`\nWrote ${scaffold.componentPath}`)
}
