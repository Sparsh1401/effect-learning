import { readFileSync } from "node:fs"
import type { ContrastExtract, ContrastMeta } from "./types"

const FRONT_MATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---/
const CODE_BLOCK_RE = /```(?:ts|tsx)?\r?\n([\s\S]*?)```/g

/** Single-line `key: value` parser — sufficient for contrast front-matter (no multiline values). */
function parseYamlBlock(raw: string): ContrastMeta {
  const lines = raw.split("\n")
  const record: Record<string, string> = {}

  for (const line of lines) {
    const match = line.match(/^([a-zA-Z]+):\s*(.*)$/)
    if (!match) continue
    const [, key, value] = match
    record[key] = value.replace(/^["']|["']$/g, "")
  }

  const required = [
    "concept",
    "problem",
    "defaultTsSolution",
    "plainTsPitfall",
    "effectWin",
    "tradeoffs",
    "whenNotToUseEffect",
    "visualize",
  ] as const

  for (const key of required) {
    if (!record[key]) {
      throw new Error(`Missing front-matter key "${key}" in contrast file`)
    }
  }

  return record as unknown as ContrastMeta
}

function extractCodeBlocks(body: string): { problemCode?: string; effectCode?: string } {
  const blocks: string[] = []
  let match: RegExpExecArray | null
  while ((match = CODE_BLOCK_RE.exec(body)) !== null) {
    blocks.push(match[1].trim())
  }

  if (blocks.length === 0) return {}

  const problemCode = blocks.find((b) => b.includes("// problem")) ?? blocks[0]
  const effectCode =
    blocks.find((b) => b.includes("// fix")) ??
    blocks.find((b) => b.includes("import { Effect")) ??
    blocks[1]

  return { problemCode, effectCode }
}

export function parseContrastFile(filePath: string): ContrastExtract {
  const source = readFileSync(filePath, "utf8")
  const fmMatch = source.match(FRONT_MATTER_RE)
  if (!fmMatch) {
    throw new Error(`No YAML front-matter found in ${filePath}`)
  }

  const meta = parseYamlBlock(fmMatch[1])
  const body = source.slice(fmMatch[0].length)
  const { problemCode, effectCode } = extractCodeBlocks(body)

  return { meta, problemCode, effectCode, filePath }
}
